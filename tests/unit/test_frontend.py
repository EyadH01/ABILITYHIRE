import pytest

from website import create_app

OLD_PAGES = ["/", "/login", "/signup", "/about", "/help", "/accessibility_map_v2", "/forgot-password"]
APP_PAGES = ["/jobs", "/jobs/123", "/map", "/map?city=Irbid", "/assistant", "/account"]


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
