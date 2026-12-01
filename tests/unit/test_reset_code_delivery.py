import logging
import smtplib

import pytest

from website import auth, pending_accounts

EMAIL = "TEST_person@example.com"
PHONE_NUMBER = "0790000000"
SMS_NOT_SET_UP = "SMS sending is not set up"
USE_EMAIL_IN_ENGLISH = "We cannot send codes by SMS. Please use your email address."
USE_EMAIL_IN_ARABIC = "لا يمكننا إرسال الرموز برسالة نصية. يرجى استخدام بريدك الإلكتروني."


class FailingMailServer:
    def __init__(self, *args):
        raise smtplib.SMTPException("TEST_server is unavailable")


@pytest.fixture
def created_codes(monkeypatch):
    codes = []
    save = pending_accounts.save_pending_password_reset

    def save_and_remember(connection, identifier):
        token, code = save(connection, identifier)
        codes.append(code)
        return token, code

    monkeypatch.setattr(auth, "save_pending_password_reset", save_and_remember)
    return codes


@pytest.fixture
def account(database):
    return database.add("jobseeker", fname="TEST_A", email=EMAIL, phoneNumber=PHONE_NUMBER, password="Old!Pass1")


def request_code(client, identifier, debug=False):
    client.application.debug = debug
    return client.post("/forgot-password", data={"identifier": identifier})


@pytest.mark.parametrize("debug", [True, False])
@pytest.mark.parametrize("identifier", [EMAIL, PHONE_NUMBER])
@pytest.mark.parametrize("mail_is_set_up", [True, False])
def test_the_code_never_appears_in_the_log(
    client, account, created_codes, monkeypatch, caplog, capfd, debug, identifier, mail_is_set_up
):
    caplog.set_level(logging.DEBUG)
    for setting in ("GMAIL_USERNAME", "GMAIL_PASSWORD"):
        if mail_is_set_up:
            monkeypatch.setenv(setting, "TEST_value")
        else:
            monkeypatch.delenv(setting, raising=False)
    monkeypatch.setattr(smtplib, "SMTP", FailingMailServer)
    request_code(client, identifier, debug)
    [code] = created_codes
    printed = capfd.readouterr()
    assert code not in caplog.text + printed.out + printed.err


@pytest.mark.parametrize(("debug", "logged"), [(True, 1), (False, 0)])
def test_missing_sms_is_logged_only_in_debug_mode(client, account, caplog, debug, logged):
    request_code(client, PHONE_NUMBER, debug)
    messages = [record.getMessage() for record in caplog.records]
    assert messages.count(SMS_NOT_SET_UP) == logged
    assert PHONE_NUMBER not in caplog.text


@pytest.mark.parametrize("debug", [True, False])
def test_a_person_using_a_phone_number_is_told_to_use_email(client, database, account, debug):
    response = request_code(client, PHONE_NUMBER, debug)
    assert response.headers["Location"] == "/forgot-password"
    page = client.get("/forgot-password").get_data(as_text=True)
    assert USE_EMAIL_IN_ENGLISH in page
    assert USE_EMAIL_IN_ARABIC in page
    assert database.rows("SELECT * FROM pending_password_resets") == []
    with client.session_transaction() as session:
        assert "password_reset_token" not in session


def test_the_email_message_does_not_turn_into_a_request_limit(client, account):
    for _ in range(pending_accounts.MAX_RESET_REQUESTS + 1):
        request_code(client, PHONE_NUMBER)
        assert USE_EMAIL_IN_ENGLISH in client.get("/forgot-password").get_data(as_text=True)


def test_an_email_code_still_leads_to_the_verification_page(client, account, monkeypatch):
    monkeypatch.setattr(auth, "send_otp_email", lambda address, code: None)
    assert request_code(client, EMAIL).headers["Location"] == "/verify"
