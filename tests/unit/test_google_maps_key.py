import re
from pathlib import Path

import pytest

from website import create_app

REPOSITORY = Path(__file__).parents[2]
MAP_PAGES = ["/accessibility_map", "/accessibility_map_v2", "/test_accessibility_map"]


def open_page(monkeypatch, page, key):
    if key is None:
        monkeypatch.delenv("GOOGLE_MAPS_BROWSER_KEY", raising=False)
    else:
        monkeypatch.setenv("GOOGLE_MAPS_BROWSER_KEY", key)
    return create_app().test_client().get(page).get_data(as_text=True)


@pytest.mark.parametrize("page", MAP_PAGES)
def test_map_pages_use_the_configured_key(monkeypatch, page):
    assert "maps.googleapis.com/maps/api/js?key=TEST_key&" in open_page(monkeypatch, page, "TEST_key")


@pytest.mark.parametrize("page", MAP_PAGES)
@pytest.mark.parametrize("key", [None, ""])
def test_map_is_not_requested_without_a_key(monkeypatch, page, key):
    html = open_page(monkeypatch, page, key)
    assert "maps.googleapis.com/maps/api/js" not in html
    assert "The map is not available" in html


def test_no_template_contains_a_google_key():
    for template in (REPOSITORY / "website" / "templates").glob("*.html"):
        assert not re.search(r"AIza[\w-]{30,}", template.read_text(encoding="utf-8")), template.name


def test_example_settings_list_the_key_without_a_value():
    lines = (REPOSITORY / ".env.example").read_text(encoding="utf-8").splitlines()
    assert "GOOGLE_MAPS_BROWSER_KEY=" in lines
