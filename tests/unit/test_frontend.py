import pytest

from website import create_app

OLD_PAGES = ["/", "/about", "/help", "/accessibility_map_v2"]
MIGRATED_PAGES = ["/login", "/signup", "/seekerinfo", "/publisherinfo", "/forgot-password", "/forget_password", "/verify",
                  "/reset-password-otp", "/reset_password/token"]
APP_PAGES = ["/jobs", "/jobs/123", "/map", "/map?city=Irbid", "/assistant", "/account", "/account/password", "/dashboard",
             "/applications", "/saved", "/post-job", "/my-jobs", "/my-jobs/5/edit", "/applicants"]


@pytest.fixture
def built_client(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "icons").mkdir()
    for name in ("index.html", "sw.js", "registerSW.js", "manifest.webmanifest", "favicon.svg", "workbox-abc.js",
                 "assets/app.js", "icons/icon-192.png", "secret.txt"):
        (tmp_path / name).write_text(f"TEST_{name}")
    app = create_app()
    app.config["FRONTEND_DIRECTORY"] = tmp_path
    return app.test_client()


@pytest.mark.parametrize("path", APP_PAGES)
def test_app_pages_serve_the_built_app(built_client, path):
    response = built_client.get(path)
    assert response.get_data(as_text=True) == "TEST_index.html"
    assert response.headers["Cache-Control"] == "no-cache"


@pytest.mark.parametrize("path", ["/sw.js", "/registerSW.js", "/manifest.webmanifest", "/favicon.svg", "/workbox-abc.js",
                                  "/assets/app.js", "/icons/icon-192.png"])
def test_built_files_are_served(built_client, path):
    assert built_client.get(path).get_data(as_text=True) == f"TEST_{path[1:]}"


def test_assets_are_cached_for_good_and_the_worker_is_not(built_client):
    assert "immutable" in built_client.get("/assets/app.js").headers["Cache-Control"]
    assert built_client.get("/sw.js").headers["Cache-Control"] == "no-cache"


@pytest.mark.parametrize("path", ["/secret.txt", "/assets/missing.js", "/assets/../secret.txt", "/icons/../secret.txt",
                                  "/jobs/abc"])
def test_nothing_else_is_served(built_client, path):
    assert built_client.get(path).status_code == 404


@pytest.mark.parametrize("path", APP_PAGES)
def test_app_pages_are_missing_before_a_build(tmp_path, path):
    app = create_app()
    app.config["FRONTEND_DIRECTORY"] = tmp_path
    assert app.test_client().get(path).status_code == 404


@pytest.mark.parametrize("path", OLD_PAGES)
def test_old_pages_still_work(built_client, path):
    response = built_client.get(path)
    assert response.status_code == 200
    assert "TEST_index.html" not in response.get_data(as_text=True)


@pytest.mark.parametrize("path", MIGRATED_PAGES)
def test_migrated_pages_serve_the_built_app(built_client, path):
    assert built_client.get(path).get_data(as_text=True) == "TEST_index.html"


@pytest.mark.parametrize("path", ["/login", "/signup", "/forgot-password", "/verify"])
def test_the_old_page_stays_until_the_app_is_built(client, path):
    response = client.get(path)
    assert response.status_code == 200
    assert "<form" in response.get_data(as_text=True)


@pytest.mark.parametrize("path", ["", "login", "signup", "forgot-password", "verify", "about", "help"])
def test_old_pages_stay_under_legacy(built_client, path):
    response = built_client.get(f"/legacy/{path}")
    assert response.status_code == 200
    assert "TEST_index.html" not in response.get_data(as_text=True)


def test_legacy_pages_keep_their_permissions(built_client):
    assert built_client.get("/legacy/publisherdashboard").status_code == 302


def test_legacy_passes_route_arguments(built_client):
    with built_client.session_transaction() as session:
        session.update(user_id=1, role="seeker")
    assert built_client.get("/legacy/edit_job/5").headers["Location"] == "/login"


@pytest.mark.parametrize("path", ["missing", "api/auth/me", "assets/app.js", "legacy/login", "health/x"])
def test_legacy_serves_only_old_pages(built_client, path):
    assert built_client.get(f"/legacy/{path}").status_code == 404


def test_old_forms_still_post_to_migrated_pages(built_client, database):
    response = built_client.post("/login", data={"email": "nobody@example.com", "password": "x"})
    assert response.headers["Location"] == "/login"


def test_messages_are_handed_to_the_app_once(built_client):
    built_client.get("/legacy/publisherdashboard")
    expected = {"messages": [{"tone": "warning", "text": "Please login as publisher first"}]}
    assert built_client.get("/api/messages").get_json() == expected
    assert built_client.get("/api/messages").get_json() == {"messages": []}


@pytest.mark.parametrize(("accepted", "encoding", "content"), [
    ("gzip, br", "br", "TEST_br"), ("gzip", "gzip", "TEST_gzip"), ("", None, "TEST_assets/app.js"),
    ("identity", None, "TEST_assets/app.js"), ("br;q=0", None, "TEST_assets/app.js"),
])
def test_compressed_files_are_served_when_accepted(built_client, accepted, encoding, content):
    assets = built_client.application.config["FRONTEND_DIRECTORY"] / "assets"
    (assets / "app.js.br").write_text("TEST_br")
    (assets / "app.js.gz").write_text("TEST_gzip")
    response = built_client.get("/assets/app.js", headers={"Accept-Encoding": accepted})
    assert response.headers.get("Content-Encoding") == encoding
    assert response.get_data(as_text=True) == content
    assert response.mimetype in ("text/javascript", "application/javascript")
    assert "Accept-Encoding" in response.headers["Vary"]
    assert "immutable" in response.headers["Cache-Control"]
