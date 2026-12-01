import re

ARABIC_MARKS = re.compile("[ً-ْ]")
LOCATION_COLUMNS = ("id", "governorate_en", "governorate_ar", "city_en", "city_ar", "latitude", "longitude",
                    "is_governorate_capital")


def load_locations(cursor):
    cursor.execute(f"SELECT {', '.join(LOCATION_COLUMNS)} FROM jordan_locations ORDER BY id")
    return [dict(zip(LOCATION_COLUMNS, row)) for row in cursor.fetchall()]


def name_variants(name):
    variants = []
    for part in (name, *re.split(r"[()]", name)):
        part = ARABIC_MARKS.sub("", part).strip()
        for variant in (part, part.replace("'", ""), part.removeprefix("Al-")):
            if variant and "(" not in variant and variant not in variants:
                variants.append(variant)
    return variants


def simplified(name):
    name = ARABIC_MARKS.sub("", name).casefold().replace("'", "").replace("-", " ").strip()
    for letter, plain in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ة", "ه"), ("ى", "ي")):
        name = name.replace(letter, plain)
    return re.sub(r"^(?:al |ال)", "", name)


def location_names(location):
    return name_variants(location["city_en"]) + name_variants(location["city_ar"])


def find_location(locations, name):
    wanted = simplified(name)
    matches = [
        location for location in locations if wanted in {simplified(known) for known in location_names(location)}
    ]
    return matches[0] if matches else None


def cities_in_the_same_place(locations, wanted, cities):
    location = find_location(locations, wanted)

    def is_same(city):
        if location is not None:
            return find_location(locations, city) is location
        return simplified(city) == simplified(wanted)

    return [city for city in cities if city and is_same(city)]


def names_to_search(locations, city, governorate):
    if governorate:
        chosen = [location for location in locations if governorate in (location["governorate_en"], location["governorate_ar"])]
        return [name for location in chosen for name in location_names(location)]
    location = find_location(locations, city)
    return location_names(location) if location else [city]


def grouped_locations(locations, language):
    governorates = {}
    for location in locations:
        governorate = governorates.setdefault(
            location["governorate_en"],
            {"value": location["governorate_en"], "name": location[f"governorate_{language}"],
             "name_en": location["governorate_en"], "name_ar": location["governorate_ar"], "cities": []},
        )
        governorate["cities"].append({
            "value": location["city_en"],
            "name": location[f"city_{language}"],
            "name_en": location["city_en"],
            "name_ar": location["city_ar"],
            "latitude": location["latitude"],
            "longitude": location["longitude"],
            "is_capital": bool(location["is_governorate_capital"]),
        })
    return list(governorates.values())


def unmatched_cities(locations, cities):
    return sorted({city for city in cities if city and find_location(locations, city) is None})
