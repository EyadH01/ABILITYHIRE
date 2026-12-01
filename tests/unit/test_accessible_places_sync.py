import json
from collections import Counter
from pathlib import Path

import pytest
import requests
from sqlite_database import MANUAL_ROWS, SqliteDatabase

from website import accessible_places_sync as places_sync

FIXTURES = Path(__file__).parent / "fixtures"
ALL_CATEGORIES = list(places_sync.CATEGORY_QUERIES)


def load_elements(name):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))["elements"]


@pytest.fixture
def recorded_places():
    return places_sync.parse_stored_places(load_elements("overpass_amman.json"), "Amman", ALL_CATEGORIES)


@pytest.fixture
def database():
    migrated = SqliteDatabase()
    migrated.migrate()
    return migrated


def count_outcomes(counts):
    outcomes = Counter()
    for (_, _, outcome), count in counts.items():
        outcomes[outcome] += count
    return outcomes


def test_recorded_response_covers_every_category_found_in_amman(recorded_places):
    assert {place["category"] for place in recorded_places} == set(ALL_CATEGORIES) - {"rehabilitation_centers"}
    assert all(place["latitude"] and place["longitude"] and place["city"] == "Amman" for place in recorded_places)


def test_repeated_elements_are_stored_once(recorded_places):
    identifiers = [place["source_place_id"] for place in recorded_places]
    assert len(identifiers) == len(set(identifiers)) < len(load_elements("overpass_amman.json"))


def test_arabic_name_is_preferred(recorded_places):
    names = {place["source_place_id"]: place["name"] for place in recorded_places}
    for element in load_elements("overpass_amman.json"):
        tags = element["tags"]
        expected = tags.get("name:ar") or tags.get("name") or ""
        assert names[f"{element['type']}/{element['id']}"] == expected
    assert any("name:ar" in element["tags"] for element in load_elements("overpass_amman.json"))


@pytest.mark.parametrize(
    ("tags", "category"),
    [
        ({"healthcare": "rehabilitation"}, "rehabilitation_centers"),
        ({"amenity": "social_facility", "social_facility:for": "disabled"}, "rehabilitation_centers"),
        ({"amenity": "hospital"}, "hospitals_and_clinics"),
        ({"amenity": "clinic", "wheelchair": "yes"}, "hospitals_and_clinics"),
        ({"amenity": "clinic"}, None),
        ({"amenity": "doctors", "wheelchair": "limited"}, "hospitals_and_clinics"),
        ({"healthcare": "clinic", "wheelchair": "yes"}, "hospitals_and_clinics"),
        ({"tourism": "hostel", "wheelchair": "yes"}, "hotels"),
        ({"amenity": "cafe", "wheelchair": "limited"}, "restaurants"),
        ({"amenity": "cafe", "wheelchair": "no"}, None),
        ({"shop": "mall", "wheelchair": "yes"}, "shops"),
        ({"highway": "elevator"}, "street_features"),
        ({"kerb": "lowered"}, "street_features"),
        ({"amenity": "parking_space", "parking_space": "disabled"}, "street_features"),
        ({"building": "yes"}, None),
    ],
)
def test_category_of_tags(tags, category):
    assert places_sync.category_of(tags) == category


def test_only_requested_categories_are_kept():
    places = places_sync.parse_stored_places(load_elements("overpass_amman.json"), "Amman", ["hotels"])
    assert {place["category"] for place in places} == {"hotels"}


def test_accessibility_tags_become_features():
    element = {"type": "node", "id": 1, "lat": 31.9, "lon": 35.9, "tags": {
        "amenity": "hospital", "wheelchair": "yes", "hearing_loop": "yes", "tactile_paving": "yes",
        "phone": "0" * 80,
    }}
    place = places_sync.parse_stored_place(element, "Amman")
    assert place["features"] == "wheelchair_entrance,tactile_paving,hearing_loop"
    assert place["wheelchair_access"] == "yes"
    assert len(place["phone_number"]) == 50


def test_place_without_coordinates_is_skipped():
    assert places_sync.parse_stored_place({"type": "way", "id": 1, "tags": {"amenity": "hospital"}}, "Amman") is None


def test_first_run_adds_and_second_run_changes_nothing(database, recorded_places):
    first = places_sync.save_places(database.cursor(), recorded_places)
    second = places_sync.save_places(database.cursor(), recorded_places)
    assert count_outcomes(first) == {"new": len(recorded_places)}
    assert count_outcomes(second) == {"unchanged": len(recorded_places)}
    assert database.rows("SELECT COUNT(*) FROM accessible_locations WHERE source = 'openstreetmap'") == [
        (len(recorded_places),)
    ]


def test_changed_place_is_updated(database, recorded_places):
    places_sync.save_places(database.cursor(), recorded_places)
    recorded_places[0]["phone_number"] = "0790000000"
    counts = count_outcomes(places_sync.save_places(database.cursor(), recorded_places))
    assert counts == {"updated": 1, "unchanged": len(recorded_places) - 1}
    assert database.rows("SELECT COUNT(*) FROM accessible_locations WHERE phone_number = '0790000000'") == [(1,)]


def test_manual_rows_and_missing_places_are_untouched(database, recorded_places):
    places_sync.save_places(database.cursor(), recorded_places)
    places_sync.save_places(database.cursor(), recorded_places[:1])
    manual_rows = database.rows(
        "SELECT name, type, features, address, latitude, longitude, phone_number, opening_hours"
        " FROM accessible_locations WHERE source = 'manual'"
    )
    assert manual_rows == MANUAL_ROWS
    assert database.rows("SELECT COUNT(*) FROM accessible_locations WHERE source = 'openstreetmap'") == [
        (len(recorded_places),)
    ]


def test_dry_run_saves_nothing(database, recorded_places):
    counts = places_sync.save_places(database.cursor(), recorded_places, dry_run=True)
    assert count_outcomes(counts) == {"new": len(recorded_places)}
    assert database.rows("SELECT COUNT(*) FROM accessible_locations") == [(len(MANUAL_ROWS),)]


def test_every_city_boundary_is_found_in_the_recorded_governorates():
    areas = places_sync.find_city_areas(load_elements("overpass_governorates.json"))
    assert set(areas) == set(places_sync.CITIES)
    assert areas["Jerash"] == 3_602_925_599


def test_city_query_uses_the_boundary_or_a_radius():
    assert "(area:3602925599)" in places_sync.city_query("Jerash", ["hotels"], 3_602_925_599)
    assert "(around:8000,32.2747,35.8961)" in places_sync.city_query("Jerash", ["hotels"], None)


class OverpassResponse:
    def __init__(self, status_code, payload=None):
        self.status_code = status_code
        self.payload = payload

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(str(self.status_code))

    def json(self):
        return self.payload


def answer_with(monkeypatch, answers):
    remaining = iter(answers)

    def answer(url, data, headers, timeout):
        assert headers == places_sync.OVERPASS_HEADERS
        response = next(remaining)
        if isinstance(response, Exception):
            raise response
        return response

    monkeypatch.setattr(places_sync.requests, "post", answer)


def test_busy_server_is_retried_with_growing_delays(monkeypatch):
    answer_with(monkeypatch, [
        OverpassResponse(429),
        OverpassResponse(504),
        requests.ReadTimeout(),
        OverpassResponse(200, {"remark": "runtime error", "elements": []}),
        OverpassResponse(200, {"elements": [{"id": 1}]}),
    ])
    delays = []
    assert places_sync.request_overpass("query", sleep=delays.append) == [{"id": 1}]
    assert delays == [30, 60, 120, 240]


def test_server_that_stays_busy_raises(monkeypatch):
    answer_with(monkeypatch, [OverpassResponse(504)] * 6)
    with pytest.raises(RuntimeError, match="HTTP 504"):
        places_sync.request_overpass("query", sleep=lambda delay: None)


def test_bad_request_is_not_retried(monkeypatch):
    answer_with(monkeypatch, [OverpassResponse(400)])
    with pytest.raises(requests.HTTPError):
        places_sync.request_overpass("query", sleep=lambda delay: pytest.fail("must not retry"))
