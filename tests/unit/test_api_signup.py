import io

import pytest
from MySQLdb import IntegrityError

from website import api_auth, api_signup, pending_accounts
from website.passwords import password_matches

PASSWORD = "Str0ng!Pass"
EMAIL = "person@example.com"
WEB = {"X-AbilityHire-Client": "web"}
NATIVE = {"X-AbilityHire-Client": "native"}
PDF = b"%PDF-1.7 document"
START = {"firstName": "TEST_First", "lastName": "TEST_Last", "email": EMAIL, "password": PASSWORD,
         "repeatPassword": PASSWORD, "role": "seeker"}
CONTACT = {"phone": "0790000000", "address": "Street 1", "city": "Amman", "country": "Jordan", "gender": "female"}


@pytest.fixture(autouse=True)
def api_database(database, monkeypatch):
    monkeypatch.setattr(api_auth, "mysql", database)
    monkeypatch.setattr(api_signup, "mysql", database)
    return database


def start(client, headers=WEB, **changes):
    return client.post("/api/auth/signup", json={**START, **changes}, headers=headers)


def finish(client, token, headers=WEB, document=("document.pdf", PDF), **changes):
    data = {"signup_token": token, "disabilityType": "visual", **CONTACT, **changes}
    if document:
        data["document"] = (io.BytesIO(document[1]), document[0])
    return client.post("/api/auth/signup/details", data=data, headers=headers, content_type="multipart/form-data")


def fields(response):
    assert response.status_code == 422, response.get_json()
    assert response.get_json()["error"]["code"] == "invalid_fields"
    return response.get_json()["error"]["fields"]


@pytest.mark.parametrize(("role", "table"), [("seeker", "jobseeker"), ("publisher", "jobpublisher")])
def test_sign_up_creates_the_account_and_signs_in(client, database, role, table):
    token = start(client, role=role).get_json()["signup_token"]
    response = finish(client, token, document=("d.pdf", PDF) if role == "seeker" else None)
    assert response.get_json()["user"] == {"id": 1, "role": role, "first_name": "TEST_First"}
    [(email, stored, phone)] = database.rows(f"SELECT email, password, phoneNumber FROM {table}")
    assert (email, phone) == (EMAIL, CONTACT["phone"])
    assert password_matches(stored, PASSWORD)
    assert client.get("/api/auth/me").get_json()["user"]["role"] == role
    assert database.rows("SELECT * FROM pending_signups") == []


def test_seeker_details_are_stored(client, database):
    finish(client, start(client).get_json()["signup_token"])
    assert database.rows("SELECT disability_type, disabilitydocument, city FROM jobseeker") == [("visual", PDF, "Amman")]


def test_native_sign_up_returns_tokens(client):
    token = start(client, NATIVE).get_json()["signup_token"]
    assert {"access_token", "refresh_token", "user"} == set(finish(client, token, NATIVE).get_json())


@pytest.mark.parametrize(("change", "field", "problem"), [
    ({"firstName": " "}, "firstName", "required"),
    ({"lastName": None}, "lastName", "required"),
    ({"firstName": "x" * 51}, "firstName", "too_long"),
    ({"email": ""}, "email", "required"),
    ({"email": "person"}, "email", "invalid"),
    ({"email": "a b@example.com"}, "email", "invalid"),
    ({"role": "admin"}, "role", "required"),
    ({"password": ""}, "password", "required"),
    ({"password": 12345678}, "password", "required"),
    ({"password": "weak", "repeatPassword": "weak"}, "password", "weak"),
    ({"repeatPassword": "Oth3r!Pass"}, "repeatPassword", "mismatch"),
])
def test_start_reports_the_field(client, database, change, field, problem):
    assert fields(start(client, **change)) == {field: problem}
    assert database.rows("SELECT * FROM pending_signups") == []


def test_start_reports_every_problem_at_once(client):
    response = client.post("/api/auth/signup", json={}, headers=WEB)
    assert set(fields(response)) == {"firstName", "lastName", "email", "role", "password"}


@pytest.mark.parametrize("table", ["jobseeker", "jobpublisher"])
def test_registered_email_is_rejected(client, database, table):
    database.add(table, fname="A", email=EMAIL)
    assert fields(start(client)) == {"email": "taken"}


@pytest.mark.parametrize(("change", "field", "problem"), [
    ({"phone": ""}, "phone", "required"),
    ({"phone": "1" * 16}, "phone", "too_long"),
    ({"address": " "}, "address", "required"),
    ({"city": ""}, "city", "required"),
    ({"country": ""}, "country", "required"),
    ({"gender": "x"}, "gender", "required"),
    ({"disabilityType": "x"}, "disabilityType", "required"),
])
def test_details_report_the_field(client, database, change, field, problem):
    token = start(client).get_json()["signup_token"]
    assert fields(finish(client, token, **change)) == {field: problem}
    assert database.rows("SELECT * FROM jobseeker") == []


@pytest.mark.parametrize(("document", "problem"), [
    (None, "required"),
    (("", PDF), "required"),
    (("d.pdf", b""), "required"),
    (("d.exe", PDF), "wrong_type"),
    (("d.pdf", b"MZ program"), "wrong_type"),
    (("d.png", PDF), "wrong_type"),
    (("d.pdf", PDF + b"x" * 10 * 1024 * 1024), "too_large"),
])
def test_seeker_document_is_checked(client, document, problem):
    token = start(client).get_json()["signup_token"]
    assert fields(finish(client, token, document=document)) == {"document": problem}


def test_very_large_uploads_are_refused(client):
    token = start(client).get_json()["signup_token"]
    assert finish(client, token, document=("d.pdf", PDF + b"x" * api_signup.MAX_REQUEST_BYTES)).status_code == 413


@pytest.mark.parametrize("document", [("d.PDF", PDF), ("d.jpg", b"\xff\xd8\xff\xe0"), ("d.jpeg", b"\xff\xd8\xff\xe1"),
                                      ("d.png", b"\x89PNG\r\n\x1a\nrest")])
def test_accepted_documents(client, document):
    token = start(client).get_json()["signup_token"]
    assert finish(client, token, document=document).status_code == 200


@pytest.mark.parametrize("table", ["jobseeker", "jobpublisher"])
def test_registered_phone_is_rejected_and_can_be_corrected(client, database, table):
    database.add(table, fname="A", email="other@example.com", phoneNumber=CONTACT["phone"])
    token = start(client).get_json()["signup_token"]
    assert fields(finish(client, token)) == {"phone": "taken"}
    assert finish(client, token, phone="0791111111").status_code == 200


def test_phone_taken_during_the_insert_is_rejected(client, database):
    token = start(client).get_json()["signup_token"]
    database.insert_error = IntegrityError(1062, "Duplicate entry")
    database.before_insert_error = lambda: database.add("jobpublisher", fname="A", phoneNumber=CONTACT["phone"])
    assert fields(finish(client, token)) == {"phone": "taken"}


@pytest.mark.parametrize("token", ["", "unknown"])
def test_details_need_a_started_sign_up(client, token):
    response = finish(client, token)
    assert response.status_code == 410
    assert response.get_json()["error"]["code"] == "signup_expired"


def test_sign_up_stops_after_too_many_rejected_attempts(client, database):
    database.add("jobpublisher", fname="A", email="other@example.com", phoneNumber=CONTACT["phone"])
    token = start(client).get_json()["signup_token"]
    for _ in range(pending_accounts.MAX_REJECTED_SIGNUP_ATTEMPTS):
        finish(client, token)
    assert finish(client, token, phone="0791111111").status_code == 410


def test_a_token_works_once(client):
    token = start(client).get_json()["signup_token"]
    finish(client, token)
    assert finish(client, token, phone="0791111111").status_code == 410


@pytest.mark.parametrize("path", ["/api/auth/signup", "/api/auth/signup/details"])
def test_requests_need_the_client_header(client, path):
    assert client.post(path, json=START).status_code == 403
