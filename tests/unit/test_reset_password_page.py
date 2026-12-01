import re

import pytest

from website import auth, pending_accounts

EMAIL = "TEST_person@example.com"


@pytest.fixture
def reset_link(database):
    database.add("password_resets", email=EMAIL, token="TEST_token", expires_at="2999-01-01 00:00:00")
    return "/reset_password/TEST_token"


@pytest.fixture
def verified_client(client, database, monkeypatch):
    codes = []
    monkeypatch.setattr(auth, "send_otp_email", lambda address, code: codes.append(code))
    database.add("jobseeker", fname="TEST_A", email=EMAIL, password="Old!Pass1", phoneNumber="1")
    client.post("/forgot-password", data={"identifier": EMAIL})
    assert pending_accounts.check_otp(database, session_token(client), codes[0]) == "verified"
    return client


def session_token(client):
    with client.session_transaction() as session:
        return session["password_reset_token"]


def form_action(response):
    assert response.status_code == 200
    return re.search(r'<form method="POST" action="([^"]+)"', response.get_data(as_text=True)).group(1)


def test_page_opened_from_a_link_submits_to_the_same_link(client, reset_link):
    assert form_action(client.get(reset_link)) == reset_link


def test_page_opened_after_a_code_submits_to_the_code_route(verified_client):
    assert form_action(verified_client.get("/reset-password-otp")) == "/reset-password-otp"


@pytest.mark.parametrize(("data", "message"), [
    ({"password": "N3w!Password", "repeatPassword": "Oth3r!Password"}, "Passwords do not match"),
    ({"password": "short", "repeatPassword": "short"}, "Password must be at least 8 characters"),
])
def test_page_shows_why_a_password_was_rejected(verified_client, data, message):
    response = verified_client.post("/reset-password-otp", data=data, follow_redirects=True)
    assert message in response.get_data(as_text=True)


def test_submitting_the_page_changes_the_password(verified_client, database):
    action = form_action(verified_client.get("/reset-password-otp"))
    data = {"password": "N3w!Password", "repeatPassword": "N3w!Password"}
    assert verified_client.post(action, data=data).headers["Location"] == "/login"
    assert database.rows("SELECT password FROM jobseeker") != [("Old!Pass1",)]
