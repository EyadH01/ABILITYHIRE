import datetime
import io

import pytest

from website import auth, pending_accounts
from website.passwords import password_matches

EMAIL = "TEST_person@example.com"
PHONE_NUMBER = "0790000000"
PASSWORD = "Str0ng!Pass"
NEW_PASSWORD = "N3w!Password"


@pytest.fixture
def sent_codes(monkeypatch):
    codes = []
    monkeypatch.setattr(auth, "send_otp_email", lambda address, code: codes.append(code))
    monkeypatch.setattr(auth, "send_otp_sms", lambda number, code: codes.append(code) or True)
    return codes


@pytest.fixture
def clock(monkeypatch):
    class Clock:
        now = datetime.datetime(2026, 1, 1, 12, 0, 0)

        def advance(self, **duration):
            self.now += datetime.timedelta(**duration)

    test_clock = Clock()
    monkeypatch.setattr(pending_accounts, "current_time", lambda: test_clock.now)
    return test_clock


@pytest.fixture
def account(database):
    return database.add("jobseeker", fname="TEST_A", email=EMAIL, phoneNumber=PHONE_NUMBER, password=PASSWORD)


def request_code(client, identifier=EMAIL):
    return client.post("/forgot-password", data={"identifier": identifier})


def enter_code(client, code):
    return client.post("/verify", data={"otp": code})


def wrong(code):
    return "100000" if code != "100000" else "100001"


def reset_password(client):
    return client.post("/reset-password-otp", data={"password": NEW_PASSWORD, "repeatPassword": NEW_PASSWORD})


def sign_up(client, role="seeker", **changes):
    data = {"firstName": "TEST_First", "lastName": "TEST_Last", "email": EMAIL, "password": PASSWORD,
            "repeatPassword": PASSWORD, "role": role, **changes}
    return client.post("/signup", data=data)


def enter_contact_details(client, role="seeker", phone=PHONE_NUMBER):
    data = {"phone": phone, "address": "a", "city": "c", "country": "j", "gender": "female"}
    if role == "seeker":
        data.update(disabilityType="visual", document=(io.BytesIO(b"x"), "x.pdf"))
    return client.post(f"/{role}info", data=data, content_type="multipart/form-data")


def session_text(client):
    with client.session_transaction() as session:
        return str(dict(session))


@pytest.mark.parametrize("identifier", [EMAIL, PHONE_NUMBER])
def test_reset_with_the_sent_code_changes_the_password(client, database, account, sent_codes, identifier):
    assert request_code(client, identifier).headers["Location"] == "/verify"
    assert enter_code(client, sent_codes[0]).headers["Location"] == "/reset-password-otp"
    assert reset_password(client).headers["Location"] == "/login"
    [(stored,)] = database.rows("SELECT password FROM jobseeker")
    assert password_matches(stored, NEW_PASSWORD)
    assert database.rows("SELECT * FROM pending_password_resets") == []


def test_code_is_stored_hashed_and_never_in_the_session(client, database, account, sent_codes):
    request_code(client)
    [(otp_hash, token_hash)] = database.rows("SELECT otp_hash, token_hash FROM pending_password_resets")
    assert sent_codes[0] not in otp_hash
    assert password_matches(otp_hash, sent_codes[0])
    assert sent_codes[0] not in session_text(client)
    assert EMAIL not in session_text(client)
    assert token_hash not in session_text(client)


def test_unknown_identifier_creates_no_reset(client, database, sent_codes):
    assert request_code(client).headers["Location"] == "/forgot-password"
    assert database.rows("SELECT * FROM pending_password_resets") == []
    assert sent_codes == []


def test_wrong_code_can_be_corrected(client, account, sent_codes):
    request_code(client)
    assert enter_code(client, wrong(sent_codes[0])).headers["Location"] == "/verify"
    assert enter_code(client, sent_codes[0]).headers["Location"] == "/reset-password-otp"


def test_too_many_wrong_codes_reject_the_right_one(client, account, sent_codes):
    request_code(client)
    for _ in range(pending_accounts.MAX_OTP_ATTEMPTS):
        enter_code(client, wrong(sent_codes[0]))
    assert enter_code(client, sent_codes[0]).headers["Location"] == "/forgot-password"
    assert reset_password(client).headers["Location"] == "/forgot-password"


def test_restoring_an_old_session_does_not_give_more_attempts(client, account, sent_codes):
    request_code(client)
    with client.session_transaction() as session:
        token = session["password_reset_token"]
    for _ in range(pending_accounts.MAX_OTP_ATTEMPTS + 1):
        enter_code(client, wrong(sent_codes[0]))
    with client.session_transaction() as session:
        session["password_reset_token"] = token
    assert enter_code(client, sent_codes[0]).headers["Location"] == "/forgot-password"


def test_expired_code_is_rejected(client, account, sent_codes, clock):
    request_code(client)
    clock.advance(minutes=5)
    response = enter_code(client, sent_codes[0])
    assert response.headers["Location"] == "/forgot-password"
    assert "OTP expired" in client.get("/forgot-password").get_data(as_text=True)


def test_code_works_just_before_it_expires(client, account, sent_codes, clock):
    request_code(client)
    clock.advance(minutes=4, seconds=59)
    assert enter_code(client, sent_codes[0]).headers["Location"] == "/reset-password-otp"


def test_verified_reset_expires(client, database, account, sent_codes, clock):
    request_code(client)
    enter_code(client, sent_codes[0])
    clock.advance(minutes=15)
    assert reset_password(client).headers["Location"] == "/forgot-password"
    assert database.rows("SELECT password FROM jobseeker") == [(PASSWORD,)]


def test_code_works_only_in_the_session_that_requested_it(client, account, sent_codes):
    request_code(client)
    other_client = client.application.test_client()
    assert enter_code(other_client, sent_codes[0]).headers["Location"] == "/forgot-password"


def test_password_cannot_be_reset_without_a_verified_code(client, database, account, sent_codes):
    assert reset_password(client).headers["Location"] == "/forgot-password"
    request_code(client)
    assert reset_password(client).headers["Location"] == "/forgot-password"
    with client.session_transaction() as session:
        session.update(otp_verified=True, identifier=EMAIL)
    assert reset_password(client).headers["Location"] == "/forgot-password"
    assert database.rows("SELECT password FROM jobseeker") == [(PASSWORD,)]


def test_used_code_cannot_be_used_again(client, account, sent_codes):
    request_code(client)
    enter_code(client, sent_codes[0])
    assert enter_code(client, sent_codes[0]).headers["Location"] == "/forgot-password"


def test_a_reset_cancels_every_other_code_of_the_account(client, account, sent_codes):
    other_client = client.application.test_client()
    request_code(other_client)
    request_code(client)
    enter_code(client, sent_codes[1])
    reset_password(client)
    assert enter_code(other_client, sent_codes[0]).headers["Location"] == "/forgot-password"


def test_code_requests_are_limited_per_account_and_allowed_again_later(client, account, sent_codes, clock):
    for _ in range(pending_accounts.MAX_RESET_REQUESTS):
        assert request_code(client).headers["Location"] == "/verify"
    assert request_code(client.application.test_client()).headers["Location"] == "/forgot-password"
    assert len(sent_codes) == pending_accounts.MAX_RESET_REQUESTS
    clock.advance(hours=1)
    assert request_code(client).headers["Location"] == "/verify"


def test_old_resets_are_removed(client, database, account, sent_codes, clock):
    request_code(client)
    clock.advance(hours=2)
    request_code(client)
    assert len(database.rows("SELECT * FROM pending_password_resets")) == 1


def test_sign_up_keeps_personal_data_out_of_the_session(client, database):
    sign_up(client)
    for value in (EMAIL, PASSWORD, "TEST_First", "TEST_Last", "scrypt"):
        assert value not in session_text(client)
    [(stored,)] = database.rows("SELECT password_hash FROM pending_signups")
    assert password_matches(stored, PASSWORD)


@pytest.mark.parametrize(("role", "dashboard"), [("seeker", "/seekerdashboard"), ("publisher", "/publisherdashboard")])
def test_finished_sign_up_removes_the_pending_row(client, database, role, dashboard):
    sign_up(client, role)
    assert enter_contact_details(client, role).headers["Location"] == dashboard
    assert database.rows("SELECT * FROM pending_signups") == []
    assert "pending_signup_token" not in session_text(client)


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_contact_details_without_a_sign_up_are_rejected(client, database, role):
    assert enter_contact_details(client, role).headers["Location"] == "/signup"


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_expired_sign_up_is_rejected(client, database, clock, role):
    sign_up(client, role)
    clock.advance(hours=1)
    assert enter_contact_details(client, role).headers["Location"] == "/signup"
    assert database.rows(f"SELECT * FROM job{role}") == []


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_sign_up_stops_after_too_many_rejected_attempts(client, database, role):
    database.add("jobpublisher", fname="TEST_B", phoneNumber=PHONE_NUMBER)
    sign_up(client, role)
    for _ in range(pending_accounts.MAX_REJECTED_SIGNUP_ATTEMPTS):
        assert enter_contact_details(client, role).status_code == 200
    assert enter_contact_details(client, role, phone="0791111111").headers["Location"] == "/signup"


def test_expired_sign_ups_are_removed(client, database, clock):
    sign_up(client)
    clock.advance(hours=1)
    sign_up(client, email="TEST_next@example.com")
    assert database.rows("SELECT email FROM pending_signups") == [("TEST_next@example.com",)]


def test_invalid_role_saves_nothing(client, database):
    assert sign_up(client, role="admin").headers["Location"] == "/signup"
    assert database.rows("SELECT * FROM pending_signups") == []
