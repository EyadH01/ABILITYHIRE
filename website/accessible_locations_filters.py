import math

from .accessible_places_sync import CATEGORY_QUERIES, CITIES

BOUND_LIMITS = {"north": 90, "south": 90, "east": 180, "west": 180}
DISABILITY_TERMS = {
    "mobility": (
        "wheelchair", "elevator", "ramp", "accessible_toilet", "lowered_kerb", "accessible_parking", "mobility",
        "حركي", "كرسي متحرك",
    ),
    "visual": ("tactile_paving", "braille", "speech_output", "visual", "بصري", "برايل", "مكفوفين"),
    "hearing": ("hearing", "sign_language", "سمعي", "لغة إشارة"),
    "cognitive": ("cognitive", "special education", "معرفي", "تعديل سلوك"),
}


def disabilities_served(features, location_type, wheelchair_access):
    description = f"{features or ''} {location_type or ''}".lower()
    served = [
        disability for disability, terms in DISABILITY_TERMS.items() if any(term in description for term in terms)
    ]
    if wheelchair_access and "mobility" not in served:
        served.insert(0, "mobility")
    return served


def parse_choice(args, parameter, choices):
    value = args.get(parameter)
    if value is not None and value not in choices:
        raise ValueError(f"{parameter} must be one of: {', '.join(choices)}")
    return value


def parse_bounds(args):
    given = [bound for bound in BOUND_LIMITS if bound in args]
    if not given:
        return None
    if len(given) < len(BOUND_LIMITS):
        raise ValueError("north, south, east and west must be given together")
    bounds = {}
    for bound, limit in BOUND_LIMITS.items():
        try:
            bounds[bound] = float(args[bound])
        except ValueError:
            raise ValueError(f"{bound} must be a number") from None
        if not math.isfinite(bounds[bound]) or abs(bounds[bound]) > limit:
            raise ValueError(f"{bound} must be between -{limit} and {limit}")
    if bounds["south"] > bounds["north"] or bounds["west"] > bounds["east"]:
        raise ValueError("south must not exceed north and west must not exceed east")
    return bounds


def parse_location_filters(args, cities=CITIES):
    return {
        "city": parse_choice(args, "city", cities),
        "category": parse_choice(args, "category", CATEGORY_QUERIES),
        "disability": parse_choice(args, "disability", DISABILITY_TERMS),
        "bounds": parse_bounds(args),
    }


def location_conditions(filters):
    if not any(filters.values()):
        return " AND (source = %s OR source IS NULL)", ["manual"]
    conditions, parameters = "", []
    for column in ("city", "category"):
        if filters[column]:
            conditions += f" AND {column} = %s"
            parameters.append(filters[column])
    if filters["bounds"]:
        bounds = filters["bounds"]
        conditions += " AND latitude BETWEEN %s AND %s AND longitude BETWEEN %s AND %s"
        parameters += [bounds["south"], bounds["north"], bounds["west"], bounds["east"]]
    return conditions, parameters
