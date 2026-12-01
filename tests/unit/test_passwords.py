import pytest
from werkzeug.security import generate_password_hash

from website.passwords import hash_password, is_password_hash, password_matches

PASSWORD = "Str0ng!Pass"
ACCOUNTS = [
    ("jobseeker", "/seekerdashboard", "seeker"),
    ("jobpublisher", "/publisherdashboard", "publisher"),
]


def log_in(client, password=PASSWORD):
    return client.post("/login", data={"email": "person@example.com", "password": password})


def stored_password(database, table):
    return database.rows(f"SELECT password FROM {table}")[0][0]


def test_hash_password_never_returns_the_password_and_uses_a_new_salt():
    first, second = hash_password(PASSWORD), hash_password(PASSWORD)
    assert first != second
    assert PASSWORD not in first
    assert len(first) <= 255


@pytest.mark.parametrize("method", ["scrypt", "pbkdf2:sha256:1000"])
def test_recognises_hashes(method):
    assert is_password_hash(generate_password_hash(PASSWORD, method=method))


@pytest.mark.parametrize("plain_text", ["", PASSWORD, "scrypt:", "scrypt:1:1:1$salt$not-hex", "pbkdf2:sha256$a$b"])
def test_does_not_mistake_plain_text_for_a_hash(plain_text):
    assert not is_password_hash(plain_text)


def test_a_stored_hash_cannot_be_used_as_the_password():
    stored = hash_password(PASSWORD)
    assert password_matches(stored, PASSWORD)
    assert not password_matches(stored, stored)


def test_plain_text_in_arabic_matches():
    assert password_matches("كلمة1!Aa", "كلمة1!Aa")
    assert not password_matches("كلمة1!Aa", "كلمة1!aa")


@pytest.mark.parametrize(("table", "dashboard", "role"), ACCOUNTS)
def test_login_with_a_hash_keeps_the_hash(client, database, table, dashboard, role):
    stored = hash_password(PASSWORD)
    database.add(table, fname="TEST_A", email="person@example.com", password=stored)
    assert log_in(client).headers["Location"] == dashboard
    assert stored_password(database, table) == stored
    with client.session_transaction() as session:
        assert session["role"] == role


@pytest.mark.parametrize(("table", "dashboard", "role"), ACCOUNTS)
def test_login_replaces_a_plain_text_password_with_a_hash(client, database, table, dashboard, role):
    database.add(table, fname="TEST_A", email="person@example.com", password=PASSWORD)
    database.add(table, fname="TEST_B", email="other@example.com", password=PASSWORD)
    assert log_in(client).headers["Location"] == dashboard
    assert is_password_hash(stored_password(database, table))
    assert database.rows(f"SELECT password FROM {table} WHERE email = 'other@example.com'") == [(PASSWORD,)]
    client.get("/logout")
    assert log_in(client).headers["Location"] == dashboard


@pytest.mark.parametrize(("table", "dashboard", "role"), ACCOUNTS)
@pytest.mark.parametrize("hashed", [True, False])
def test_wrong_password_fails_and_changes_nothing(client, database, table, dashboard, role, hashed):
    stored = hash_password(PASSWORD) if hashed else PASSWORD
    database.add(table, fname="TEST_A", email="person@example.com", password=stored)
    response = log_in(client, "Wr0ng!Pass")
    assert response.headers["Location"] == "/login"
    assert stored_password(database, table) == stored
    with client.session_transaction() as session:
        assert "user_id" not in session


def test_unknown_email_fails(client, database):
    assert log_in(client).headers["Location"] == "/login"


@pytest.mark.parametrize("table", ["jobseeker", "jobpublisher"])
def test_reset_by_link_stores_a_hash(client, database, table):
    database.add(table, fname="TEST_A", email="person@example.com", password=PASSWORD)
    database.sqlite.execute("INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)",
                            ("person@example.com", "token", "2999-01-01 00:00:00"))
    response = client.post("/reset_password/token", data={"password": "N3w!Password", "repeatPassword": "N3w!Password"})
    assert response.headers["Location"] == "/login"
    assert password_matches(stored_password(database, table), "N3w!Password")
    assert is_password_hash(stored_password(database, table))
