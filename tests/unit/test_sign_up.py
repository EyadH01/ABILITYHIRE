import io
import re

import MySQLdb
import pytest

from website import auth
from website.passwords import is_password_hash, password_matches

PHONE_NUMBER = "0790000000"
EMAIL = "TEST_person@example.com"
CONTACT_DETAILS = {
    "phone": PHONE_NUMBER,
    "address": "TEST_Street 1",
    "city": "TEST_Amman",
    "country": "TEST_Jordan",
    "gender": "female",
}
DUPLICATE_ENTRY = MySQLdb.IntegrityError(1062, "Duplicate entry")
PHONE_TAKEN_IN_ENGLISH = "This phone number is already registered"
PHONE_TAKEN_IN_ARABIC = "رقم الهاتف هذا مسجل بالفعل"


def register(database, table, **values):
    database.add(table, **{"fname": "TEST_Other", **values})


def registered_accounts(database):
    return [table for table in ("jobseeker", "jobpublisher") for _ in database.rows(f"SELECT 1 FROM {table}")]


def fail_insert(database, error, table="jobseeker", **values):
    database.insert_error = error
    if values:
        database.before_insert_error = lambda: register(database, table, **values)


def submit_sign_up(client, role):
    return client.post(
        "/signup",
        data={
            "firstName": "TEST_First",
            "lastName": "TEST_Last",
            "email": EMAIL,
            "password": "Str0ng!Pass",
            "repeatPassword": "Str0ng!Pass",
            "role": role,
        },
    )


def submit_contact_details(client, role):
    details = dict(CONTACT_DETAILS)
    if role == "seeker":
        details.update(disabilityType="mobility", document=(io.BytesIO(b"document"), "document.pdf"))
    return client.post(f"/{role}info", data=details, content_type="multipart/form-data")


def assert_form_shows_phone_is_taken(response):
    page = response.get_data(as_text=True)
    assert response.status_code == 200
    assert PHONE_TAKEN_IN_ENGLISH in page
    assert PHONE_TAKEN_IN_ARABIC in page
    for field in ("phone", "address", "city", "country"):
        assert f'value="{CONTACT_DETAILS[field]}"' in page
    assert re.search(r'value="female"\s+checked', page)


@pytest.mark.parametrize("role", ["seeker", "publisher"])
@pytest.mark.parametrize("registered_table", ["jobseeker", "jobpublisher"])
def test_registered_phone_number_returns_the_filled_form(client, database, role, registered_table):
    submit_sign_up(client, role)
    register(database, registered_table, phoneNumber=PHONE_NUMBER)
    response = submit_contact_details(client, role)
    assert_form_shows_phone_is_taken(response)
    assert registered_accounts(database) == [registered_table]
    assert database.rows("SELECT email FROM pending_signups") == [(EMAIL,)]
    with client.session_transaction() as session:
        assert "user_id" not in session


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_phone_number_taken_during_insert_returns_the_filled_form(client, database, role):
    submit_sign_up(client, role)
    other_table = "jobpublisher" if role == "seeker" else "jobseeker"
    fail_insert(database, DUPLICATE_ENTRY, other_table, phoneNumber=PHONE_NUMBER)
    assert_form_shows_phone_is_taken(submit_contact_details(client, role))
    assert registered_accounts(database) == [other_table]


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_email_taken_during_insert_shows_the_email_message(client, database, monkeypatch, role):
    submit_sign_up(client, role)
    fail_insert(database, DUPLICATE_ENTRY, email=EMAIL)
    rollbacks = []
    monkeypatch.setattr(database, "rollback", lambda: rollbacks.append(True))
    response = submit_contact_details(client, role)
    assert response.status_code == 200
    assert auth.EMAIL_ALREADY_REGISTERED in response.get_data(as_text=True)
    assert rollbacks


def test_other_integrity_errors_are_not_reported_as_duplicates(client, database):
    client.application.config["PROPAGATE_EXCEPTIONS"] = True
    submit_sign_up(client, "publisher")
    fail_insert(database, MySQLdb.IntegrityError(1048, "Column cannot be null"))
    with pytest.raises(MySQLdb.IntegrityError):
        submit_contact_details(client, "publisher")


def test_seeker_form_keeps_the_selected_disability_type(client, database):
    submit_sign_up(client, "seeker")
    register(database, "jobseeker", phoneNumber=PHONE_NUMBER)
    page = submit_contact_details(client, "seeker").get_data(as_text=True)
    assert re.search(r'<option value="mobility"\s+selected', page)


@pytest.mark.parametrize("registered_table", ["jobseeker", "jobpublisher"])
def test_registered_email_keeps_its_message(client, database, registered_table):
    register(database, registered_table, email=EMAIL)
    response = submit_sign_up(client, "seeker")
    assert response.headers["Location"] == "/signup"
    page = client.get("/signup").get_data(as_text=True)
    assert "Email already exists. Please use a different email or login." in page


@pytest.mark.parametrize(
    ("role", "table", "dashboard"),
    [("seeker", "jobseeker", "/seekerdashboard"), ("publisher", "jobpublisher", "/publisherdashboard")],
)
def test_successful_sign_up_redirects_to_the_dashboard(client, database, role, table, dashboard):
    assert submit_sign_up(client, role).headers["Location"] == f"/{role}info"
    response = submit_contact_details(client, role)
    assert response.status_code == 302
    assert response.headers["Location"] == dashboard
    assert registered_accounts(database) == [table]
    with client.session_transaction() as session:
        assert (session["user_id"], session["role"]) == (1, role)


@pytest.mark.parametrize(("role", "table"), [("seeker", "jobseeker"), ("publisher", "jobpublisher")])
def test_sign_up_stores_a_hash_of_the_password(client, database, role, table):
    submit_sign_up(client, role)
    submit_contact_details(client, role)
    [(stored_password,)] = database.rows(f"SELECT password FROM {table}")
    assert is_password_hash(stored_password)
    assert password_matches(stored_password, "Str0ng!Pass")
