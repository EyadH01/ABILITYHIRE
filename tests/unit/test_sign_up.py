import io
import re

import MySQLdb
import pytest

from website import auth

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


class FakeDatabase:
    def __init__(self):
        self.registered = set()
        self.insert_error = None
        self.registered_during_insert = set()
        self.inserted_tables = []
        self.committed = False
        self.rolled_back = False
        self.lastrowid = 7
        self.connection = self
        self.found = None

    def cursor(self):
        return self

    def close(self):
        pass

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True

    def execute(self, query, parameters=()):
        insert = re.search(r"INSERT INTO (\w+)", query)
        if insert:
            if self.insert_error:
                self.registered |= self.registered_during_insert
                raise self.insert_error
            self.inserted_tables.append(insert.group(1))
            return
        table = re.search(r"FROM (\w+)", query).group(1)
        self.found = (parameters[0],) if (table, parameters[0]) in self.registered else None

    def fetchone(self):
        return self.found


@pytest.fixture
def database(monkeypatch):
    fake_database = FakeDatabase()
    monkeypatch.setattr(auth, "mysql", fake_database)
    return fake_database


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
    database.registered = {(registered_table, PHONE_NUMBER)}
    database.insert_error = DUPLICATE_ENTRY if registered_table == f"job{role}" else None
    response = submit_contact_details(client, role)
    assert_form_shows_phone_is_taken(response)
    assert database.inserted_tables == []
    with client.session_transaction() as session:
        assert session["basic_info"]["email"] == EMAIL
        assert "user_id" not in session


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_phone_number_taken_during_insert_returns_the_filled_form(client, database, role):
    submit_sign_up(client, role)
    database.insert_error = DUPLICATE_ENTRY
    database.registered_during_insert = {("jobseeker", PHONE_NUMBER)}
    assert_form_shows_phone_is_taken(submit_contact_details(client, role))
    assert database.rolled_back
    assert not database.committed


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_email_taken_during_insert_shows_the_email_message(client, database, role):
    submit_sign_up(client, role)
    database.insert_error = DUPLICATE_ENTRY
    database.registered_during_insert = {("jobseeker", EMAIL)}
    response = submit_contact_details(client, role)
    assert response.status_code == 200
    assert auth.EMAIL_ALREADY_REGISTERED in response.get_data(as_text=True)
    assert database.rolled_back


def test_other_integrity_errors_are_not_reported_as_duplicates(client, database):
    client.application.config["PROPAGATE_EXCEPTIONS"] = True
    submit_sign_up(client, "publisher")
    database.insert_error = MySQLdb.IntegrityError(1048, "Column cannot be null")
    with pytest.raises(MySQLdb.IntegrityError):
        submit_contact_details(client, "publisher")


def test_seeker_form_keeps_the_selected_disability_type(client, database):
    submit_sign_up(client, "seeker")
    database.registered = {("jobseeker", PHONE_NUMBER)}
    page = submit_contact_details(client, "seeker").get_data(as_text=True)
    assert re.search(r'<option value="mobility"\s+selected', page)


@pytest.mark.parametrize("registered_table", ["jobseeker", "jobpublisher"])
def test_registered_email_keeps_its_message(client, database, registered_table):
    database.registered = {(registered_table, EMAIL)}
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
    assert database.inserted_tables == [table]
    assert database.committed
    with client.session_transaction() as session:
        assert (session["user_id"], session["role"]) == (7, role)
