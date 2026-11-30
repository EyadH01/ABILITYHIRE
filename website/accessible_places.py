import logging

import requests
from flask import Blueprint, jsonify, request

from .accessible_places_service import MAX_RADIUS_METERS, PLACE_CATEGORIES, find_accessible_places

accessible_places = Blueprint("accessible_places", __name__)
logger = logging.getLogger(__name__)
CATEGORIES = [*PLACE_CATEGORIES, "street_features"]


@accessible_places.route("/api/accessible_places")
def list_accessible_places():
    category = request.args.get("category", "")
    if category not in CATEGORIES:
        return jsonify({"error": f"category must be one of: {', '.join(CATEGORIES)}"}), 400
    try:
        latitude = float(request.args["lat"])
        longitude = float(request.args["lng"])
        radius = int(request.args.get("radius", 1500))
    except (KeyError, ValueError):
        return jsonify({"error": "lat and lng are required numbers, radius must be an integer"}), 400
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180) or not 1 <= radius <= MAX_RADIUS_METERS:
        return jsonify({"error": f"invalid coordinates or radius (max {MAX_RADIUS_METERS} m)"}), 400

    language = "ar" if request.args.get("lang") == "ar" else "en"
    try:
        places = find_accessible_places(category, latitude, longitude, radius, language)
    except (requests.RequestException, RuntimeError):
        logger.exception("accessible places lookup failed", extra={"category": category})
        return jsonify({"error": "places provider is unavailable, try again later"}), 502
    return jsonify({"category": category, "places": places})
