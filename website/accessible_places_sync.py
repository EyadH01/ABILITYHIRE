import time
from collections import Counter
from datetime import datetime, timezone

import requests

from .accessible_places_service import (
    OVERPASS_HEADERS,
    OVERPASS_URL,
    STREET_FEATURES,
    osm_accessibility_features,
    osm_address,
    parse_osm_element,
    street_feature_of,
)

SOURCE = "openstreetmap"
GOVERNORATE_ADMIN_LEVEL = "4"
OVERPASS_RELATION_AREA_OFFSET = 3_600_000_000
OVERPASS_QUERY_SECONDS = 180
OVERPASS_REQUEST_TIMEOUT = 240
PAUSE_BETWEEN_REQUESTS = 10
RETRY_DELAYS = (30, 60, 120, 240, 240)
RETRYABLE_STATUS_CODES = {429, 502, 503, 504}

CITIES = {
    "Amman": {"names": {"Amman", "عمان"}, "center": (31.9539, 35.9106), "radius": 20_000},
    "Irbid": {"names": {"Irbid", "إربد"}, "center": (32.5556, 35.8500), "radius": 10_000},
    "Zarqa": {"names": {"Zarqa", "الزرقاء"}, "center": (32.0728, 36.0880), "radius": 10_000},
    "Madaba": {"names": {"Madaba", "مادبا"}, "center": (31.7165, 35.7939), "radius": 8_000},
    "Ma'an": {"names": {"Ma'an", "Maan", "معان"}, "center": (30.1962, 35.7360), "radius": 8_000},
    "Jerash": {"names": {"Jerash", "Jarash", "جرش", "محافظة جرش"}, "center": (32.2747, 35.8961), "radius": 8_000},
}

CAPITAL_RADIUS = 10_000
CITY_RADIUS = 5_000
GOVERNORATE_BOUNDARY_NAMES = {
    "Amman": {"Amman", "عمان", "العاصمة", "محافظة العاصمة"},
    "Balqa": {"Balqa", "Al-Balqa", "Al Balqa", "البلقاء", "محافظة البلقاء"},
    "Mafraq": {"Mafraq", "Al-Mafraq", "Al Mafraq", "المفرق", "محافظة المفرق"},
    "Ajloun": {"Ajloun", "Ajlun", "عجلون", "محافظة عجلون"},
    "Karak": {"Karak", "Al-Karak", "Al Karak", "الكرك", "محافظة الكرك"},
    "Tafilah": {"Tafilah", "Tafila", "At Tafilah", "At-Tafilah", "الطفيلة", "محافظة الطفيلة"},
    "Aqaba": {"Aqaba", "Al Aqabah", "العقبة", "محافظة العقبة"},
}

WHEELCHAIR_ACCESSIBLE = '["wheelchair"~"^(yes|limited)$"]'
CATEGORY_QUERIES = {
    "rehabilitation_centers": [
        'nwr["healthcare"="rehabilitation"]',
        'nwr["amenity"="social_facility"]["social_facility:for"~"disabled"]',
    ],
    "hospitals_and_clinics": [
        'nwr["amenity"="hospital"]',
        'nwr["healthcare"="hospital"]',
        f'nwr["amenity"~"^(clinic|doctors)$"]{WHEELCHAIR_ACCESSIBLE}',
        f'nwr["healthcare"="clinic"]{WHEELCHAIR_ACCESSIBLE}',
    ],
    "hotels": [f'nwr["tourism"~"^(hotel|guest_house|hostel)$"]{WHEELCHAIR_ACCESSIBLE}'],
    "restaurants": [f'nwr["amenity"~"^(restaurant|cafe|fast_food)$"]{WHEELCHAIR_ACCESSIBLE}'],
    "shops": [f'nwr["shop"]{WHEELCHAIR_ACCESSIBLE}'],
    "street_features": [query for query, _ in STREET_FEATURES.values()],
}

SENSORY_FEATURE_TAGS = {
    "tactile_paving": {"tactile_paving": {"yes"}},
    "braille": {"tactile_writing:braille": {"yes"}, "tactile_writing:braille:ar": {"yes"}},
    "speech_output": {"speech_output": {"yes"}, "traffic_signals:sound": {"yes"}},
    "hearing_loop": {"hearing_loop": {"yes"}, "audio_loop": {"yes"}},
    "sign_language": {"sign_language": {"yes"}},
}

COLUMN_LENGTHS = {"name": 255, "address": 255, "phone_number": 50, "opening_hours": 255}
STORED_COLUMNS = (
    "name",
    "type",
    "features",
    "address",
    "latitude",
    "longitude",
    "phone_number",
    "opening_hours",
    "category",
    "city",
    "wheelchair_access",
)


def category_of(tags):
    accessible = tags.get("wheelchair") in {"yes", "limited"}
    amenity, healthcare = tags.get("amenity"), tags.get("healthcare")
    if healthcare == "rehabilitation":
        return "rehabilitation_centers"
    if amenity == "social_facility" and "disabled" in tags.get("social_facility:for", ""):
        return "rehabilitation_centers"
    if "hospital" in (amenity, healthcare):
        return "hospitals_and_clinics"
    if accessible and (amenity in {"clinic", "doctors"} or healthcare == "clinic"):
        return "hospitals_and_clinics"
    if accessible and tags.get("tourism") in {"hotel", "guest_house", "hostel"}:
        return "hotels"
    if accessible and amenity in {"restaurant", "cafe", "fast_food"}:
        return "restaurants"
    if accessible and "shop" in tags:
        return "shops"
    return "street_features" if street_feature_of(tags) else None


def sensory_features(tags):
    return [
        feature
        for feature, accepted_tags in SENSORY_FEATURE_TAGS.items()
        if any(tags.get(tag) in values for tag, values in accepted_tags.items())
    ]


def stored_features(tags, category):
    features = osm_accessibility_features(tags, category) + sensory_features(tags)
    street_feature = street_feature_of(tags)
    if category == "street_features" and street_feature not in features:
        features.insert(0, street_feature)
    return features


def parse_stored_place(element, city):
    tags = element.get("tags", {})
    category = category_of(tags)
    if category is None:
        return None
    place = parse_osm_element(element, None)
    if place["latitude"] is None or place["longitude"] is None:
        return None
    stored = {
        "source_place_id": f"{element['type']}/{element['id']}",
        "name": tags.get("name:ar") or tags.get("name") or "",
        "type": category,
        "features": ",".join(stored_features(tags, category)) or None,
        "address": osm_address(tags),
        "latitude": place["latitude"],
        "longitude": place["longitude"],
        "phone_number": tags.get("phone") or tags.get("contact:phone"),
        "opening_hours": tags.get("opening_hours"),
        "category": category,
        "city": city,
        "wheelchair_access": tags.get("wheelchair") if tags.get("wheelchair") in {"yes", "limited"} else None,
    }
    for column, length in COLUMN_LENGTHS.items():
        stored[column] = stored[column] and stored[column][:length]
    return stored


def parse_stored_places(elements, city, categories):
    places = (parse_stored_place(element, city) for element in elements)
    unique_places = {place["source_place_id"]: place for place in places if place}
    return [place for place in unique_places.values() if place["category"] in categories]


def request_overpass(query, sleep=time.sleep):
    for delay in (*RETRY_DELAYS, None):
        try:
            response = requests.post(
                OVERPASS_URL, data={"data": query}, headers=OVERPASS_HEADERS, timeout=OVERPASS_REQUEST_TIMEOUT
            )
            if response.status_code not in RETRYABLE_STATUS_CODES:
                response.raise_for_status()
                result = response.json()
                if "remark" not in result:
                    return result["elements"]
                failure = result["remark"]
            else:
                failure = f"HTTP {response.status_code}"
        except (requests.Timeout, requests.ConnectionError) as error:
            failure = type(error).__name__
        if delay is None:
            raise RuntimeError(f"Overpass did not answer: {failure}")
        sleep(delay)


def find_city_areas(elements, cities=CITIES):
    areas = {}
    for element in elements:
        tags = element.get("tags", {})
        names = {tags.get("name"), tags.get("name:en"), tags.get("name:ar")}
        for city, details in cities.items():
            if names & details["names"]:
                areas[city] = OVERPASS_RELATION_AREA_OFFSET + element["id"]
    return areas


def governorates_query():
    return (
        f"[out:json][timeout:{OVERPASS_QUERY_SECONDS}];"
        'area["ISO3166-1"="JO"]["admin_level"="2"]->.jordan;'
        f'rel(area.jordan)["boundary"="administrative"]["admin_level"="{GOVERNORATE_ADMIN_LEVEL}"];out tags;'
    )


def city_query(city, categories, area, cities=CITIES):
    if area:
        location = f"(area:{area})"
    else:
        latitude, longitude = cities[city]["center"]
        location = f"(around:{cities[city]['radius']},{latitude},{longitude})"
    statements = "".join(
        f"{query}{location};" for category in categories for query in CATEGORY_QUERIES[category]
    )
    return f"[out:json][timeout:{OVERPASS_QUERY_SECONDS}];({statements});out center;"


def city_areas(locations):
    areas = {}
    for location in locations:
        is_capital = location["is_governorate_capital"]
        areas[location["city_en"]] = CITIES.get(location["city_en"]) or {
            "names": set(),
            "center": (location["latitude"], location["longitude"]),
            "radius": CAPITAL_RADIUS if is_capital else CITY_RADIUS,
        }
    return areas


def governorate_areas(locations):
    return {
        location["city_en"]: {
            "names": GOVERNORATE_BOUNDARY_NAMES.get(location["governorate_en"])
            or {location["governorate_en"], location["governorate_ar"], f"محافظة {location['governorate_ar']}"},
            "center": (location["latitude"], location["longitude"]),
            "radius": CITIES.get(location["city_en"], {}).get("radius", CAPITAL_RADIUS),
            "governorate": location["governorate_en"],
        }
        for location in locations
        if location["is_governorate_capital"]
    }


def same_value(stored, current):
    if isinstance(current, float):
        return stored is not None and abs(stored - current) < 1e-7
    return stored == current


def load_synced_places(cursor):
    cursor.execute(
        f"SELECT source_place_id, {', '.join(STORED_COLUMNS)} FROM accessible_locations WHERE source = %s", (SOURCE,)
    )
    return {row[0]: dict(zip(STORED_COLUMNS, row[1:])) for row in cursor.fetchall()}


def save_places(cursor, places, dry_run=False):
    synced_at = datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)
    known_places = load_synced_places(cursor)
    counts = Counter()
    for place in places:
        place_id = place["source_place_id"]
        values = {column: place[column] for column in STORED_COLUMNS}
        known = known_places.get(place_id)
        if known is None:
            outcome = "new"
        elif all(same_value(known[column], values[column]) for column in STORED_COLUMNS):
            outcome = "unchanged"
        else:
            outcome = "updated"
        counts[place["city"], place["category"], outcome] += 1
        known_places[place_id] = values
        if dry_run:
            continue
        if outcome == "new":
            columns = (*STORED_COLUMNS, "source", "source_place_id", "last_synced_at")
            cursor.execute(
                f"INSERT INTO accessible_locations ({', '.join(columns)}) VALUES ({', '.join(['%s'] * len(columns))})",
                (*values.values(), SOURCE, place_id, synced_at),
            )
        else:
            assignments = ", ".join(f"{column} = %s" for column in (*STORED_COLUMNS, "last_synced_at"))
            cursor.execute(
                f"UPDATE accessible_locations SET {assignments} WHERE source = %s AND source_place_id = %s",
                (*values.values(), synced_at, SOURCE, place_id),
            )
    return counts
