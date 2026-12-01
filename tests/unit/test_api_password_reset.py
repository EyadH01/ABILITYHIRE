import datetime

import pytest

from website import api_auth, api_password_reset, pending_accounts
from website.passwords import password_matches

EMAIL = "person@example.com"
PHONE = "0790000000"
OLD, NEW = "Old!Pass1", "N3w!Password"
WEB = {"X-AbilityHire-Client": "web"}


@pytest.fixture(autouse=True)
def api_database(database, monkeypatch):
    monkeypatch.setattr(api_auth, "mysql", database)
    monkeypatch.setattr(api_password_reset, "mysql", database)
    return database


@pytest.fixture
def codes(monkeypatch):
    sent = []
    monkeypatch.setattr(api_password_reset, "send_otp_email", lambda address, code: sent.append(code))
    return sent


@pytest.fixture
def clock(monkeypatch):
    class Clock:
        now = datetime.datetime(2026, 1, 1, 12)

    for module in (pending_accounts, api_password_reset):
        monkeypatch.setattr(module, "current_time", lambda: Clock.now)
    return Clock


@pytest.fixture(params=["jobseeker", "jobpublisher"])
def account(request, database):
    database.add(request.param, fname="A", email=EMAIL, phoneNumber=PHONE, password=OLD)
    return request.param


def post(client, path="", **body):
    return client.post(f"/api/auth/password-reset{path}", json=body, headers=WEB)


def request_code(client, identifier=EMAIL):
    return post(client, identifier=identifier).get_json()["reset_token"]


def confirm(client, token, **changes):
    return post(client, "/confirm", reset_token=token, **{"password": NEW, "repeatPassword": NEW, **changes})


def code_of(response):
    return response.get_json()["error"]["code"]


def test_reset_changes_the_password(client, database, account, codes):
    token = request_code(client)
    assert post(client, "/verify", reset_token=token, code=codes[0]).get_json() == {"verified": True}
    assert confirm(client, token).get_json() == {"reset": True}
    [(stored,)] = database.rows(f"SELECT password FROM {account}")
    assert password_matches(stored, NEW)
    assert database.rows("SELECT * FROM pending_password_resets") == []


@pytest.mark.parametrize(("identifier", "problem"), [
    ("", "required"), (None, "required"), ("nobody@example.com", "not_found"), ("0799999999", "not_found"),
    (PHONE, "sms_not_available"),
])
def test_request_reports_the_problem(client, database, account, codes, identifier, problem):
    response = post(client, identifier=identifier)
    assert response.status_code == 422
    assert response.get_json()["error"]["fields"] == {"identifier": problem}
    assert codes == []
    assert database.rows("SELECT * FROM pending_password_resets") == []


def test_requests_are_limited(client, account, codes):
    for _ in range(pending_accounts.MAX_RESET_REQUESTS):
        assert post(client, identifier=EMAIL).status_code == 201
    assert code_of(post(client, identifier=EMAIL)) == "too_many_requests"


def test_the_code_is_never_in_the_reply(client, account, codes):
    body = post(client, identifier=EMAIL).get_data(as_text=True)
    assert codes[0] not in body


def test_wrong_code_then_right_code(client, account, codes):
    token = request_code(client)
    assert code_of(post(client, "/verify", reset_token=token, code="000000")) == "code_incorrect"
    assert post(client, "/verify", reset_token=token, code=codes[0]).status_code == 200


def test_too_many_wrong_codes(client, account, codes):
    token = request_code(client)
    for _ in range(pending_accounts.MAX_OTP_ATTEMPTS):
        post(client, "/verify", reset_token=token, code="000000")
    assert code_of(post(client, "/verify", reset_token=token, code=codes[0])) == "too_many_attempts"


def test_expired_code(client, account, codes, clock):
    token = request_code(client)
    clock.now += pending_accounts.OTP_LIFETIME
    assert code_of(post(client, "/verify", reset_token=token, code=codes[0])) == "code_expired"


@pytest.mark.parametrize("token", ["", "unknown", None])
def test_unknown_token(client, account, codes, token):
    assert code_of(post(client, "/verify", reset_token=token, code="123456")) == "reset_expired"
    assert code_of(confirm(client, token)) == "reset_expired"


def test_confirm_needs_a_verified_code(client, database, account, codes):
    assert code_of(confirm(client, request_code(client))) == "reset_expired"
    assert database.rows(f"SELECT password FROM {account}") == [(OLD,)]


@pytest.mark.parametrize(("change", "problem"), [
    ({"password": ""}, {"password": "required"}),
    ({"password": "weak", "repeatPassword": "weak"}, {"password": "weak"}),
    ({"repeatPassword": "x"}, {"repeatPassword": "mismatch"}),
])
def test_confirm_checks_the_password_and_can_be_repeated(client, account, codes, change, problem):
    token = request_code(client)
    post(client, "/verify", reset_token=token, code=codes[0])
    assert confirm(client, token, **change).get_json()["error"]["fields"] == problem
    assert confirm(client, token).status_code == 200


def test_missing_code(client, account, codes):
    response = post(client, "/verify", reset_token=request_code(client))
    assert response.get_json()["error"]["fields"] == {"code": "required"}


def add_link(database, expires_at="2026-01-01 13:00:00"):
    database.add("password_resets", email=EMAIL, token="TEST_token", expires_at=expires_at)


def use_link(client, token="TEST_token", **changes):
    return post(client, "/link", token=token, **{"password": NEW, "repeatPassword": NEW, **changes})


def test_link_changes_the_password_once(client, database, account, clock):
    add_link(database)
    assert use_link(client).get_json() == {"reset": True}
    assert password_matches(database.rows(f"SELECT password FROM {account}")[0][0], NEW)
    assert code_of(use_link(client)) == "reset_expired"


def test_expired_link(client, database, account, clock):
    add_link(database, "2026-01-01 11:59:59")
    assert code_of(use_link(client)) == "reset_expired"


def test_link_checks_the_password(client, database, account, clock):
    add_link(database)
    assert use_link(client, repeatPassword="x").get_json()["error"]["fields"] == {"repeatPassword": "mismatch"}
    assert use_link(client).status_code == 200


@pytest.mark.parametrize("path", ["", "/verify", "/confirm", "/link"])
def test_requests_need_the_client_header(client, path):
    assert client.post(f"/api/auth/password-reset{path}", json={}).status_code == 403
