import datetime

import pytest

from website import api_auth, api_tokens, auth
from website.passwords import hash_password, is_password_hash

PASSWORD = "Str0ng!Pass"
EMAIL = "person@example.com"
WEB = {"X-AbilityHire-Client": "web"}
NATIVE = {"X-AbilityHire-Client": "native"}
ACCOUNTS = [("jobseeker", "seeker"), ("jobpublisher", "publisher")]


@pytest.fixture
def api_database(database, monkeypatch):
    monkeypatch.setattr(api_auth, "mysql", database)
    return database


@pytest.fixture
def account(api_database):
    return api_database.add("jobseeker", fname="TEST_Sara", email=EMAIL, phoneNumber="1", password=hash_password(PASSWORD))


@pytest.fixture
def clock(monkeypatch):
    class Clock:
        now = datetime.datetime(2026, 1, 1, 12, 0, 0)

    monkeypatch.setattr(api_tokens, "current_time", lambda: Clock.now)
    return Clock


def log_in(client, headers=WEB, password=PASSWORD):
    return client.post("/api/auth/login", json={"email": EMAIL, "password": password}, headers=headers)


def refresh(client, token=None, headers=NATIVE):
    return client.post("/api/auth/refresh", json={"refresh_token": token}, headers=headers)


def me(client, access_token=None):
    headers = {"Authorization": f"Bearer {access_token}"} if access_token else {}
    return client.get("/api/auth/me", headers=headers).get_json()["user"]


def new_client(client):
    return client.application.test_client()


@pytest.mark.parametrize(("table", "role"), ACCOUNTS)
def test_web_login_sets_http_only_cookies_and_the_session(client, api_database, table, role):
    api_database.add(table, fname="TEST_A", email=EMAIL, password=hash_password(PASSWORD))
    response = log_in(client)
    assert response.status_code == 200
    assert response.get_json() == {"user": {"id": 1, "role": role, "first_name": "TEST_A"}}
    cookies = [value for name, value in response.headers if name == "Set-Cookie" and "_token=" in value]
    assert len(cookies) == 2
    assert all("HttpOnly" in cookie and "SameSite=Lax" in cookie for cookie in cookies)
    assert any("Path=/api/auth" in cookie for cookie in cookies)
    with client.session_transaction() as session:
        assert (session["user_id"], session["role"]) == (1, role)


def test_cookies_are_secure_over_https(client, account):
    response = client.post("/api/auth/login", json={"email": EMAIL, "password": PASSWORD}, headers=WEB,
                           base_url="https://localhost")
    cookies = [value for name, value in response.headers if name == "Set-Cookie" and "_token=" in value]
    assert all("Secure" in cookie for cookie in cookies)


def test_native_login_returns_tokens_and_sets_no_cookies(client, account):
    response = log_in(client, NATIVE)
    assert {"user", "access_token", "refresh_token"} == set(response.get_json())
    assert "Set-Cookie" not in response.headers
    assert me(new_client(client), response.get_json()["access_token"])["first_name"] == "TEST_Sara"


def test_login_replaces_a_plain_text_password(client, api_database):
    api_database.add("jobseeker", fname="A", email=EMAIL, password=PASSWORD)
    assert log_in(client).status_code == 200
    assert is_password_hash(api_database.rows("SELECT password FROM jobseeker")[0][0])


@pytest.mark.parametrize("password", ["wrong", PASSWORD.lower()])
def test_wrong_password_is_rejected(client, account, password):
    response = log_in(client, password=password)
    assert response.status_code == 401
    assert response.get_json() == {"error": {"code": "invalid_credentials", "message": "Invalid email or password."}}
    assert me(client) is None


@pytest.mark.parametrize("body", [{}, {"email": EMAIL}, {"password": "x"}, {"email": 1, "password": []}, [], ["a"], "text", None])
def test_incomplete_login_is_rejected(client, account, body):
    response = client.post("/api/auth/login", json=body, headers=WEB)
    assert response.status_code == 400
    assert response.get_json()["error"]["code"] == "missing_fields"


@pytest.mark.parametrize("path", ["login", "refresh", "logout"])
@pytest.mark.parametrize("headers", [{}, {"X-AbilityHire-Client": "other"}])
def test_requests_without_the_client_header_are_rejected(client, account, path, headers):
    response = client.post(f"/api/auth/{path}", json={"email": EMAIL, "password": PASSWORD}, headers=headers)
    assert response.status_code == 403


def test_me_is_empty_when_signed_out(client, api_database):
    assert me(client) is None


def test_me_uses_the_existing_web_session(client, account):
    client.post("/login", data={"email": EMAIL, "password": PASSWORD})
    assert me(client) == {"id": account, "role": "seeker", "first_name": "TEST_Sara"}


def test_me_is_empty_after_the_account_is_deleted(client, api_database, account):
    token = log_in(client, NATIVE).get_json()["access_token"]
    api_database.sqlite.execute("DELETE FROM jobseeker")
    assert me(new_client(client), token) is None


@pytest.mark.parametrize("token", ["", "x", "a.b.c"])
def test_invalid_access_tokens_are_ignored(client, account, token):
    log_in(client)
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).get_json()["user"] is None


def test_access_tokens_expire(client, account, monkeypatch):
    token = log_in(client, NATIVE).get_json()["access_token"]
    monkeypatch.setattr(api_tokens, "ACCESS_TOKEN_SECONDS", -1)
    assert me(new_client(client), token) is None


def test_access_token_cannot_be_signed_with_another_key(client, account):
    forged = api_tokens.create_access_token("other-key", {"id": account, "role": "seeker"})
    assert me(client, forged) is None


def test_refresh_returns_new_tokens(client, account):
    first = log_in(client, NATIVE).get_json()
    second = refresh(new_client(client), first["refresh_token"]).get_json()
    assert second["refresh_token"] != first["refresh_token"]
    assert me(new_client(client), second["access_token"])["id"] == account


def test_web_refresh_restores_an_expired_session(client, account):
    log_in(client)
    client.delete_cookie("session")
    client.delete_cookie("access_token")
    assert me(client) is None
    assert refresh(client, headers=WEB).status_code == 200
    assert me(client)["id"] == account


def test_web_ignores_a_refresh_token_in_the_body(client, account):
    token = log_in(client, NATIVE).get_json()["refresh_token"]
    response = refresh(new_client(client), token, headers=WEB)
    assert response.status_code == 401


def test_native_ignores_the_refresh_cookie(client, account):
    log_in(client)
    assert refresh(client, headers=NATIVE).status_code == 401


def test_using_a_refresh_token_twice_signs_every_copy_out(client, account):
    first = log_in(client, NATIVE).get_json()["refresh_token"]
    second = refresh(new_client(client), first).get_json()["refresh_token"]
    assert refresh(new_client(client), first).status_code == 401
    assert refresh(new_client(client), second).status_code == 401


def test_another_device_stays_signed_in(client, account):
    phone = log_in(new_client(client), NATIVE).get_json()["refresh_token"]
    tablet = log_in(new_client(client), NATIVE).get_json()["refresh_token"]
    refresh(new_client(client), phone)
    refresh(new_client(client), phone)
    assert refresh(new_client(client), tablet).status_code == 200


def test_refresh_tokens_expire_and_are_removed(client, api_database, account, clock):
    token = log_in(client, NATIVE).get_json()["refresh_token"]
    clock.now += datetime.timedelta(days=30)
    assert refresh(new_client(client), token).status_code == 401
    log_in(client, NATIVE)
    assert len(api_database.rows("SELECT * FROM refresh_tokens")) == 1


@pytest.mark.parametrize("token", [None, "", "unknown", 5, ["a"]])
def test_invalid_refresh_tokens_are_rejected(client, account, token):
    response = refresh(client, token)
    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "signed_out"


def test_refresh_tokens_are_stored_hashed(client, api_database, account):
    token = log_in(client, NATIVE).get_json()["refresh_token"]
    assert token not in str(api_database.rows("SELECT * FROM refresh_tokens"))


def test_refresh_fails_after_the_account_is_deleted(client, api_database, account):
    token = log_in(client, NATIVE).get_json()["refresh_token"]
    api_database.sqlite.execute("DELETE FROM jobseeker")
    assert refresh(new_client(client), token).status_code == 401


def test_web_logout_clears_everything(client, api_database, account):
    log_in(client)
    assert client.post("/api/auth/logout", headers=WEB).status_code == 204
    assert me(client) is None
    assert refresh(client, headers=WEB).status_code == 401
    assert api_database.rows("SELECT * FROM refresh_tokens") == []


def test_native_logout_revokes_the_token(client, account):
    token = log_in(client, NATIVE).get_json()["refresh_token"]
    client.post("/api/auth/logout", json={"refresh_token": token}, headers=NATIVE)
    assert refresh(new_client(client), token).status_code == 401


def test_logout_without_signing_in_works(client, api_database):
    assert client.post("/api/auth/logout", headers=WEB).status_code == 204


@pytest.mark.parametrize("way", ["code", "link"])
def test_a_password_reset_signs_every_device_out(client, api_database, account, monkeypatch, way):
    token = log_in(new_client(client), NATIVE).get_json()["refresh_token"]
    passwords = {"password": "N3w!Password", "repeatPassword": "N3w!Password"}
    if way == "code":
        codes = []
        monkeypatch.setattr(auth, "send_otp_email", lambda address, code: codes.append(code))
        client.post("/forgot-password", data={"identifier": EMAIL})
        client.post("/verify", data={"otp": codes[0]})
        assert client.post("/reset-password-otp", data=passwords).headers["Location"] == "/login"
    else:
        api_database.add("password_resets", email=EMAIL, token="TEST_token", expires_at="2999-01-01 00:00:00")
        assert client.post("/reset_password/TEST_token", data=passwords).headers["Location"] == "/login"
    assert refresh(new_client(client), token).status_code == 401


def test_a_password_reset_keeps_other_people_signed_in(client, api_database, account):
    api_database.add("jobpublisher", fname="B", email="other@example.com", phoneNumber="2", password=hash_password(PASSWORD))
    other = client.post("/api/auth/login", json={"email": "other@example.com", "password": PASSWORD}, headers=NATIVE)
    api_database.add("password_resets", email=EMAIL, token="TEST_token", expires_at="2999-01-01 00:00:00")
    client.post("/reset_password/TEST_token", data={"password": "N3w!Password", "repeatPassword": "N3w!Password"})
    assert refresh(new_client(client), other.get_json()["refresh_token"]).status_code == 200


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_map_places_accept_a_native_token(client, api_database, monkeypatch, role):
    table = dict((name, table) for table, name in ACCOUNTS)[role]
    api_database.add(table, fname="A", email=EMAIL, password=hash_password(PASSWORD))
    token = log_in(client, NATIVE).get_json()["access_token"]
    response = new_client(client).post("/api/accessible_locations", json={}, headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 400


def test_notifications_accept_a_native_token(client, api_database):
    api_database.add("jobpublisher", fname="A", email=EMAIL, password=hash_password(PASSWORD))
    api_database.add("notifications", sender_id=1, receiver_id=1, job_id=1, message="m", status="unread", type="apply")
    token = log_in(client, NATIVE).get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    other_client = new_client(client)
    assert other_client.get("/notifications/count", headers=headers).get_json() == {"unread_count": 1}
    assert other_client.post("/notifications/mark_all_read", headers=headers).status_code == 200
    assert other_client.get("/notifications/count", headers=headers).get_json() == {"unread_count": 0}


@pytest.mark.parametrize("origin", ["capacitor://localhost", "https://localhost"])
def test_native_origins_may_call_the_api(client, api_database, origin):
    response = client.options("/api/auth/login", headers={
        "Origin": origin, "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,x-abilityhire-client,authorization",
    })
    assert response.headers["Access-Control-Allow-Origin"] == origin
    allowed = response.headers["Access-Control-Allow-Headers"].lower()
    assert all(header in allowed for header in ("content-type", "x-abilityhire-client", "authorization"))
    assert "Access-Control-Allow-Credentials" not in response.headers


def test_other_origins_may_not(client, api_database):
    response = client.get("/api/auth/me", headers={"Origin": "https://example.org"})
    assert "Access-Control-Allow-Origin" not in response.headers


def test_extra_origins_come_from_the_settings(monkeypatch, api_database):
    from website import create_app

    monkeypatch.setenv("CORS_ORIGINS", "https://app.example.com, https://other.example.com")
    response = create_app().test_client().get("/api/auth/me", headers={"Origin": "https://other.example.com"})
    assert response.headers["Access-Control-Allow-Origin"] == "https://other.example.com"


def test_me_tells_the_web_whether_a_session_can_be_restored(client, account):
    assert client.get("/api/auth/me").get_json()["can_restore"] is False
    log_in(client)
    client.delete_cookie("session")
    client.delete_cookie("access_token")
    assert client.get("/api/auth/me").get_json() == {"user": None, "can_restore": True}
