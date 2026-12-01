import os
import time

import requests

GOOGLE_NEARBY_URL = "https://places.googleapis.com/v1/places:searchNearby"
GOOGLE_TEXT_URL = "https://places.googleapis.com/v1/places:searchText"
OVERPASS_URL = "https://overpass-api.de/api/interpreter"
OVERPASS_HEADERS = {"User-Agent": "ABILITYHIRE/1.0 (+https://github.com/EyadH01/ABILITYHIRE)"}
GOOGLE_FIELDS = "places.id,places.displayName,places.formattedAddress,places.location,places.accessibilityOptions,places.nationalPhoneNumber,places.googleMapsUri"
MAX_RADIUS_METERS = 5000
CACHE_SECONDS = 6 * 60 * 60

PLACE_CATEGORIES = {
    "restaurants": {"types": ["restaurant", "cafe"]},
    "hotels": {"types": ["hotel", "lodging"]},
    "shops": {"types": ["shopping_mall", "supermarket", "store"]},
    "clinics": {"types": ["doctor", "hospital", "physiotherapist"]},
    "rehabilitation_centers": {"text": "rehabilitation center for people with disabilities"},
}

STREET_FEATURES = {
    "elevator": ('node["highway"="elevator"]', lambda tags: tags.get("highway") == "elevator"),
    "ramp": ('way["ramp:wheelchair"="yes"]', lambda tags: tags.get("ramp:wheelchair") == "yes"),
    "accessible_toilet": ('node["toilets:wheelchair"="yes"]', lambda tags: tags.get("toilets:wheelchair") == "yes"),
    "lowered_kerb": ('node["kerb"~"^(lowered|flush)$"]', lambda tags: tags.get("kerb") in {"lowered", "flush"}),
    "accessible_parking": (
        'node["amenity"="parking_space"]["parking_space"="disabled"]',
        lambda tags: tags.get("parking_space") == "disabled",
    ),
}

OSM_PLACE_QUERIES = {
    "restaurants": ['node["amenity"~"^(restaurant|cafe|fast_food)$"]'],
    "hotels": ['node["tourism"~"^(hotel|guest_house|hostel)$"]', 'way["tourism"~"^(hotel|guest_house|hostel)$"]'],
    "shops": ['node["shop"]', 'way["shop"~"^(mall|supermarket)$"]'],
    "clinics": ['node["amenity"~"^(clinic|doctors|hospital)$"]', 'way["amenity"~"^(clinic|hospital)$"]'],
    "rehabilitation_centers": ['node["healthcare"="rehabilitation"]', 'way["healthcare"="rehabilitation"]'],
}

ACCESSIBILITY_LABELS = {
    "wheelchairAccessibleEntrance": "wheelchair_entrance",
    "wheelchairAccessibleRestroom": "wheelchair_restroom",
    "wheelchairAccessibleSeating": "wheelchair_seating",
    "wheelchairAccessibleParking": "wheelchair_parking",
}

_cache: dict[tuple, tuple[float, list[dict]]] = {}


def _cached(key, fetch):
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < CACHE_SECONDS:
        return hit[1]
    result = fetch()
    _cache[key] = (time.time(), result)
    return result


def parse_google_place(place, category):
    options = place.get("accessibilityOptions", {})
    features = [label for field, label in ACCESSIBILITY_LABELS.items() if options.get(field)]
    location = place.get("location", {})
    return {
        "source": "google",
        "id": place.get("id"),
        "name": place.get("displayName", {}).get("text"),
        "category": category,
        "address": place.get("formattedAddress"),
        "phone_number": place.get("nationalPhoneNumber"),
        "latitude": location.get("latitude"),
        "longitude": location.get("longitude"),
        "features": features,
        "google_maps_url": place.get("googleMapsUri"),
    }


def parse_osm_element(element, feature):
    latitude = element.get("lat", element.get("center", {}).get("lat"))
    longitude = element.get("lon", element.get("center", {}).get("lon"))
    return {
        "source": "openstreetmap",
        "id": f"osm-{element['type']}-{element['id']}",
        "name": element.get("tags", {}).get("name"),
        "category": "street_features",
        "address": None,
        "phone_number": None,
        "latitude": latitude,
        "longitude": longitude,
        "features": [feature],
        "google_maps_url": None,
    }


def osm_accessibility_features(tags, category):
    features = []
    if tags.get("wheelchair") == "yes":
        features.append("wheelchair_entrance")
    elif tags.get("wheelchair") == "limited":
        features.append("wheelchair_limited")
    if tags.get("toilets:wheelchair") == "yes":
        features.append("wheelchair_restroom")
    if category == "rehabilitation_centers":
        features.append("rehabilitation_services")
    return features


def osm_address(tags):
    return " ".join(filter(None, [tags.get("addr:street"), tags.get("addr:city")])) or None


def search_osm_places(category, latitude, longitude, radius):
    around = f"(around:{radius},{latitude},{longitude})"
    accessible_only = "" if category == "rehabilitation_centers" else '["wheelchair"~"^(yes|limited)$"]'
    statements = "".join(f"{query}{accessible_only}{around};" for query in OSM_PLACE_QUERIES[category])
    response = requests.post(
        OVERPASS_URL,
        data={"data": f"[out:json][timeout:15];({statements});out center;"},
        headers=OVERPASS_HEADERS,
        timeout=20,
    )
    response.raise_for_status()
    places = []
    for element in response.json().get("elements", []):
        tags = element.get("tags", {})
        place = parse_osm_element(element, None)
        place.update(
            category=category,
            features=osm_accessibility_features(tags, category),
            phone_number=tags.get("phone"),
            address=osm_address(tags),
        )
        places.append(place)
    return places


def search_google_places(category, latitude, longitude, radius, language):
    api_key = os.environ.get("GOOGLE_PLACES_API_KEY")
    if not api_key:
        raise RuntimeError("GOOGLE_PLACES_API_KEY is not set")
    config = PLACE_CATEGORIES[category]
    circle = {"circle": {"center": {"latitude": latitude, "longitude": longitude}, "radius": radius}}
    headers = {"X-Goog-Api-Key": api_key, "X-Goog-FieldMask": GOOGLE_FIELDS}
    if "types" in config:
        body = {"includedTypes": config["types"], "maxResultCount": 20, "locationRestriction": circle, "languageCode": language}
        url = GOOGLE_NEARBY_URL
    else:
        body = {"textQuery": config["text"], "pageSize": 20, "locationBias": circle, "languageCode": language}
        url = GOOGLE_TEXT_URL
    response = requests.post(url, json=body, headers=headers, timeout=10)
    response.raise_for_status()
    return [parse_google_place(place, category) for place in response.json().get("places", [])]


def street_feature_of(tags):
    return next((name for name, (_, matches) in STREET_FEATURES.items() if matches(tags)), None)


def search_street_features(latitude, longitude, radius):
    around = f"(around:{radius},{latitude},{longitude})"
    statements = "".join(f"{query}{around};" for query, _ in STREET_FEATURES.values())
    response = requests.post(
        OVERPASS_URL,
        data={"data": f"[out:json][timeout:15];({statements});out center;"},
        headers=OVERPASS_HEADERS,
        timeout=20,
    )
    response.raise_for_status()
    places = []
    for element in response.json().get("elements", []):
        feature = street_feature_of(element.get("tags", {}))
        if feature:
            places.append(parse_osm_element(element, feature))
    return places


def is_google_enabled():
    return os.environ.get("GOOGLE_PLACES_ENABLED") == "1" and bool(os.environ.get("GOOGLE_PLACES_API_KEY"))


def find_accessible_places(category, latitude, longitude, radius, language="en"):
    radius = min(radius, MAX_RADIUS_METERS)
    key = (category, round(latitude, 3), round(longitude, 3), radius, language)
    if category == "street_features":
        return _cached(key, lambda: search_street_features(latitude, longitude, radius))
    if not is_google_enabled():
        return _cached(key, lambda: search_osm_places(category, latitude, longitude, radius))
    return _cached(key, lambda: search_google_places(category, latitude, longitude, radius, language))
