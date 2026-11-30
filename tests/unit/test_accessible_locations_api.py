import pytest
from sqlite_database import SqliteDatabase

from website import views
from website.accessible_locations_filters import disabilities_served

SYNCED_ROWS = [
    ("مطعم", "restaurants", "wheelchair_entrance", 31.96, 35.92, "restaurants", "Amman", "openstreetmap", "node/1", "yes"),
    ("مستشفى", "hospitals_and_clinics", None, 32.55, 35.85, "hospitals_and_clinics", "Irbid", "openstreetmap", "way/2", None),
    ("", "street_features", "tactile_paving", 30.19, 35.73, "street_features", "Ma'an", "openstreetmap", "node/3", None),
]


@pytest.fixture
def database(monkeypatch):
    migrated = SqliteDatabase()
    migrated.migrate()
    migrated.sqlite.executemany(
        "INSERT INTO accessible_locations (name, type, features, latitude, longitude, category, city, source,"
        " source_place_id, wheelchair_access) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        SYNCED_ROWS,
    )
    monkeypatch.setattr(views, "mysql", migrated)
    return migrated


def get_locations(client, **parameters):
    response = client.get("/api/accessible_locations", query_string=parameters)
    assert response.status_code == 200
    return response.get_json()["locations"]


def test_without_filters_only_the_original_centers_are_returned(client, database):
    locations = get_locations(client)
    assert [location["name"] for location in locations] == ["مركز يدوي", "أكاديمية المكفوفين"]
    assert locations[0]["features"] == ["دعم حركي", " مدخل خاص"]
    assert {"id", "name", "type", "features", "address", "latitude", "longitude", "phone_number", "opening_hours"} <= set(
        locations[0]
    )


@pytest.mark.parametrize(
    ("parameters", "latitudes"),
    [
        ({"city": "Amman"}, [31.96]),
        ({"city": "Ma'an"}, [30.19]),
        ({"category": "hospitals_and_clinics"}, [32.55]),
        ({"city": "Amman", "category": "hospitals_and_clinics"}, []),
        ({"disability": "mobility"}, [31.95, 31.96]),
        ({"disability": "visual"}, [32.01, 30.19]),
        ({"disability": "hearing"}, []),
        ({"disability": "cognitive"}, []),
        ({"north": 32.0, "south": 31.9, "east": 36.0, "west": 35.9}, [31.95, 31.96]),
        ({"north": 32.0, "south": 31.9, "east": 36.0, "west": 35.9, "category": "restaurants"}, [31.96]),
    ],
)
def test_filters(client, database, parameters, latitudes):
    assert [location["latitude"] for location in get_locations(client, **parameters)] == latitudes


def test_items_describe_their_source(client, database):
    [place] = get_locations(client, city="Amman")
    assert (place["category"], place["city"], place["source"], place["wheelchair_access"], place["disabilities"]) == (
        "restaurants", "Amman", "openstreetmap", "yes", ["mobility"],
    )


VALID_BOUNDS = {"north": "32", "south": "31", "east": "36", "west": "35"}


@pytest.mark.parametrize(
    "parameters",
    [
        {"city": "Paris"},
        {"city": ""},
        {"category": "casinos"},
        {"disability": "unknown"},
        {"north": "32"},
        {"north": "32", "south": "31", "east": "36"},
        {**VALID_BOUNDS, "north": "abc"},
        {**VALID_BOUNDS, "south": "nan"},
        {**VALID_BOUNDS, "east": "inf"},
        {**VALID_BOUNDS, "north": "91"},
        {**VALID_BOUNDS, "west": "-181"},
        {**VALID_BOUNDS, "south": "33"},
        {**VALID_BOUNDS, "west": "37"},
        {"city": "Amman' OR 1=1 --"},
    ],
)
def test_bad_parameters_are_rejected(client, database, parameters):
    response = client.get("/api/accessible_locations", query_string=parameters)
    assert response.status_code == 400
    assert response.get_json()["error"]


@pytest.mark.parametrize(
    ("features", "location_type", "wheelchair_access", "disabilities"),
    [
        ("wheelchair_limited", "shops", "limited", ["mobility"]),
        (None, "hotels", "yes", ["mobility"]),
        ("elevator", "street_features", None, ["mobility"]),
        ("accessible_parking", "street_features", None, ["mobility"]),
        ("tactile_paving,braille", "street_features", None, ["visual"]),
        ("hearing_loop", "hospitals_and_clinics", None, ["hearing"]),
        ("لغة إشارة", "rehabilitation", None, ["hearing"]),
        ("دعم حركي وبصري", "medical", None, ["mobility", "visual"]),
        ("تعليم فردي", "special education", None, ["cognitive"]),
        (None, "hospitals_and_clinics", None, []),
    ],
)
def test_disability_mapping(features, location_type, wheelchair_access, disabilities):
    assert sorted(disabilities_served(features, location_type, wheelchair_access)) == sorted(disabilities)
