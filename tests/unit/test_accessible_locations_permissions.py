import pytest
from sqlite_database import SqliteDatabase

from website import views

PLACE = {"name": "TEST_Place", "type": "mobility", "features": ["ramp"], "address": "TEST_Street",
         "latitude": 31.9, "longitude": 35.9}
CHANGES = [("post", PLACE, 201), ("put", {"id": 1, **PLACE}, 200), ("delete", {"id": 1}, 200)]
SIGN_IN_MESSAGE = "Please sign in to add, edit or delete places"
PERMISSION_MESSAGE = "Only job seekers and publishers can add, edit or delete places"


@pytest.fixture
def places(monkeypatch):
    database = SqliteDatabase()
    database.migrate()
    monkeypatch.setattr(views, "mysql", database)
    return database


def stored_places(places):
    return places.rows("SELECT id, name FROM accessible_locations ORDER BY id")


@pytest.mark.parametrize(("method", "body", "_"), CHANGES)
def test_changes_need_sign_in(client, places, method, body, _):
    before = stored_places(places)
    response = getattr(client, method)("/api/accessible_locations", json=body)
    assert response.status_code == 401
    assert response.get_json() == {"error": SIGN_IN_MESSAGE}
    assert stored_places(places) == before


@pytest.mark.parametrize(("method", "body", "_"), CHANGES)
@pytest.mark.parametrize("role", [None, "admin"])
def test_changes_need_a_seeker_or_publisher_role(client, places, method, body, _, role):
    before = stored_places(places)
    with client.session_transaction() as session:
        session.update(user_id=1, role=role)
    response = getattr(client, method)("/api/accessible_locations", json=body)
    assert response.status_code == 403
    assert response.get_json() == {"error": PERMISSION_MESSAGE}
    assert stored_places(places) == before


@pytest.mark.parametrize(("method", "body", "status"), CHANGES)
@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_signed_in_users_can_change_places(client, places, method, body, status, role):
    with client.session_transaction() as session:
        session.update(user_id=1, role=role)
    before = stored_places(places)
    assert getattr(client, method)("/api/accessible_locations", json=body).status_code == status
    assert stored_places(places) != before


def test_reading_stays_public(client, places):
    response = client.get("/api/accessible_locations")
    assert response.status_code == 200
    assert response.get_json()["locations"]
