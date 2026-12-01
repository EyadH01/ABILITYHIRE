import pytest
import requests

from website import accessible_places_service as service

GOOGLE_PLACE = {
    "id": "abc",
    "displayName": {"text": "Hashem Restaurant"},
    "formattedAddress": "Amman, Jordan",
    "nationalPhoneNumber": "06 000 0000",
    "location": {"latitude": 31.95, "longitude": 35.93},
    "accessibilityOptions": {"wheelchairAccessibleEntrance": True, "wheelchairAccessibleRestroom": False},
    "googleMapsUri": "https://maps.google.com/?cid=1",
}


class FakeResponse:
    def __init__(self, payload):
        self.payload = payload

    def raise_for_status(self):
        pass

    def json(self):
        return self.payload


def test_google_place_keeps_only_true_accessibility_options():
    place = service.parse_google_place(GOOGLE_PLACE, "restaurants")
    assert place["features"] == ["wheelchair_entrance"]
    assert place["name"] == "Hashem Restaurant"
    assert (place["latitude"], place["longitude"]) == (31.95, 35.93)


def test_google_place_without_accessibility_data_has_no_features():
    place = service.parse_google_place({"id": "x", "location": {}}, "hotels")
    assert place["features"] == []


@pytest.mark.parametrize(
    ("tags", "feature"),
    [
        ({"highway": "elevator"}, "elevator"),
        ({"ramp:wheelchair": "yes"}, "ramp"),
        ({"toilets:wheelchair": "yes"}, "accessible_toilet"),
        ({"kerb": "lowered"}, "lowered_kerb"),
        ({"kerb": "flush"}, "lowered_kerb"),
        ({"amenity": "parking_space", "parking_space": "disabled"}, "accessible_parking"),
        ({"kerb": "raised"}, None),
    ],
)
def test_street_feature_detection(tags, feature):
    assert service.street_feature_of(tags) == feature


def test_osm_way_uses_center_coordinates():
    element = {"type": "way", "id": 7, "center": {"lat": 31.9, "lon": 35.9}, "tags": {"ramp:wheelchair": "yes"}}
    place = service.parse_osm_element(element, "ramp")
    assert (place["id"], place["latitude"], place["longitude"]) == ("osm-way-7", 31.9, 35.9)


def test_nearby_search_sends_types_and_field_mask(monkeypatch):
    monkeypatch.setenv("GOOGLE_PLACES_API_KEY", "test-key")
    monkeypatch.setenv("GOOGLE_PLACES_ENABLED", "1")
    calls = []

    def fake_post(url, json, headers, timeout):
        calls.append((url, json, headers))
        return FakeResponse({"places": [GOOGLE_PLACE]})

    monkeypatch.setattr(service.requests, "post", fake_post)
    places = service.find_accessible_places("restaurants", 31.95, 35.93, 1000)
    url, body, headers = calls[0]
    assert url == service.GOOGLE_NEARBY_URL
    assert body["includedTypes"] == ["restaurant", "cafe"]
    assert "places.accessibilityOptions" in headers["X-Goog-FieldMask"]
    assert places[0]["category"] == "restaurants"


def test_rehabilitation_centers_use_text_search(monkeypatch):
    monkeypatch.setenv("GOOGLE_PLACES_API_KEY", "test-key")
    monkeypatch.setenv("GOOGLE_PLACES_ENABLED", "1")
    calls = []
    monkeypatch.setattr(
        service.requests, "post", lambda url, json, headers, timeout: calls.append(url) or FakeResponse({})
    )
    assert service.find_accessible_places("rehabilitation_centers", 31.95, 35.93, 1000) == []
    assert calls == [service.GOOGLE_TEXT_URL]


def test_results_are_cached(monkeypatch):
    monkeypatch.setenv("GOOGLE_PLACES_API_KEY", "test-key")
    monkeypatch.setenv("GOOGLE_PLACES_ENABLED", "1")
    calls = []
    monkeypatch.setattr(
        service.requests, "post", lambda url, json, headers, timeout: calls.append(url) or FakeResponse({})
    )
    service.find_accessible_places("hotels", 31.95, 35.93, 1000)
    service.find_accessible_places("hotels", 31.9501, 35.9301, 1000)
    assert len(calls) == 1


def test_radius_is_capped(monkeypatch):
    monkeypatch.setenv("GOOGLE_PLACES_API_KEY", "test-key")
    monkeypatch.setenv("GOOGLE_PLACES_ENABLED", "1")
    bodies = []
    monkeypatch.setattr(
        service.requests, "post", lambda url, json, headers, timeout: bodies.append(json) or FakeResponse({})
    )
    service.find_accessible_places("shops", 31.95, 35.93, 50_000)
    assert bodies[0]["locationRestriction"]["circle"]["radius"] == service.MAX_RADIUS_METERS


def test_without_google_key_places_come_from_openstreetmap(monkeypatch):
    monkeypatch.delenv("GOOGLE_PLACES_API_KEY", raising=False)
    sent = []
    payload = {"elements": [{
        "type": "node", "id": 5, "lat": 31.95, "lon": 35.93,
        "tags": {"name": "Cafe", "wheelchair": "yes", "toilets:wheelchair": "yes", "phone": "+962 6 000 0000"},
    }]}

    def fake_post(url, data, headers, timeout):
        sent.append((url, data["data"]))
        return FakeResponse(payload)

    monkeypatch.setattr(service.requests, "post", fake_post)
    places = service.find_accessible_places("restaurants", 31.95, 35.93, 1000)
    url, query = sent[0]
    assert url == service.OVERPASS_URL
    assert '["wheelchair"~"^(yes|limited)$"]' in query
    assert places[0]["category"] == "restaurants"
    assert places[0]["features"] == ["wheelchair_entrance", "wheelchair_restroom"]
    assert places[0]["phone_number"] == "+962 6 000 0000"


@pytest.mark.parametrize(
    ("tags", "category", "features"),
    [
        ({"wheelchair": "yes"}, "hotels", ["wheelchair_entrance"]),
        ({"wheelchair": "limited"}, "shops", ["wheelchair_limited"]),
        ({"wheelchair": "no"}, "clinics", []),
        ({}, "rehabilitation_centers", ["rehabilitation_services"]),
    ],
)
def test_osm_accessibility_features(tags, category, features):
    assert service.osm_accessibility_features(tags, category) == features


def test_rehabilitation_centers_are_not_filtered_by_wheelchair_tag(monkeypatch):
    monkeypatch.delenv("GOOGLE_PLACES_API_KEY", raising=False)
    queries = []
    monkeypatch.setattr(
        service.requests, "post", lambda url, data, headers, timeout: queries.append(data["data"]) or FakeResponse({})
    )
    service.find_accessible_places("rehabilitation_centers", 31.95, 35.93, 1000)
    assert '"wheelchair"' not in queries[0]
    assert '["healthcare"="rehabilitation"]' in queries[0]


def test_street_features_query_overpass(monkeypatch):
    payload = {"elements": [
        {"type": "node", "id": 1, "lat": 31.9, "lon": 35.9, "tags": {"highway": "elevator"}},
        {"type": "node", "id": 2, "lat": 31.9, "lon": 35.9, "tags": {"kerb": "raised"}},
    ]}
    monkeypatch.setattr(service.requests, "post", lambda url, data, headers, timeout: FakeResponse(payload))
    places = service.find_accessible_places("street_features", 31.95, 35.93, 1000)
    assert [place["features"] for place in places] == [["elevator"]]


@pytest.mark.parametrize("category", ["clinics", "street_features"])
def test_overpass_requests_identify_the_application(monkeypatch, category):
    monkeypatch.delenv("GOOGLE_PLACES_API_KEY", raising=False)
    sent_headers = []
    monkeypatch.setattr(
        service.requests,
        "post",
        lambda url, data, headers, timeout: sent_headers.append(headers) or FakeResponse({}),
    )
    service.find_accessible_places(category, 31.95, 35.93, 1000)
    assert sent_headers[0]["User-Agent"] == "ABILITYHIRE/1.0 (+https://github.com/EyadH01/ABILITYHIRE)"


def test_endpoint_returns_places(client, monkeypatch):
    monkeypatch.setattr(
        "website.accessible_places.find_accessible_places",
        lambda category, lat, lng, radius, language: [{"name": "Clinic", "language": language}],
    )
    response = client.get("/api/accessible_places?category=clinics&lat=31.95&lng=35.93&lang=ar")
    assert response.status_code == 200
    assert response.get_json() == {"category": "clinics", "places": [{"name": "Clinic", "language": "ar"}]}


@pytest.mark.parametrize(
    "query",
    [
        "category=casinos&lat=31.9&lng=35.9",
        "category=clinics&lng=35.9",
        "category=clinics&lat=abc&lng=35.9",
        "category=clinics&lat=120&lng=35.9",
        "category=clinics&lat=31.9&lng=35.9&radius=0",
        "category=clinics&lat=31.9&lng=35.9&radius=99999",
    ],
)
def test_endpoint_rejects_bad_input(client, query):
    assert client.get(f"/api/accessible_places?{query}").status_code == 400


def test_endpoint_hides_provider_errors(client, monkeypatch):
    def fail(*args):
        raise requests.ConnectionError("down")

    monkeypatch.setattr("website.accessible_places.find_accessible_places", fail)
    response = client.get("/api/accessible_places?category=hotels&lat=31.9&lng=35.9")
    assert response.status_code == 502
    assert "down" not in response.get_data(as_text=True)


@pytest.mark.parametrize(("key", "enabled"), [("test-key", ""), ("test-key", "0"), ("", "1"), ("", "")])
def test_google_is_never_called_unless_it_is_enabled(monkeypatch, key, enabled):
    monkeypatch.setenv("GOOGLE_PLACES_API_KEY", key)
    monkeypatch.setenv("GOOGLE_PLACES_ENABLED", enabled)
    called = []
    monkeypatch.setattr(service, "search_google_places", lambda *args: called.append("google"))
    monkeypatch.setattr(service, "search_osm_places", lambda *args: called.append("osm") or [])
    service.find_accessible_places("restaurants", 31.9, 35.9, 500)
    assert called == ["osm"]
