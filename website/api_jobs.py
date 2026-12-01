from functools import wraps

from flask import Blueprint, jsonify, request

from . import mysql
from .accessible_places_sync import CITIES
from .api_auth import client_header_required, current_user
from .api_errors import api_error
from .jordan_locations import grouped_locations, load_locations
from .job_records import featured_jobs, search_jobs

api_jobs = Blueprint("api_jobs", __name__, url_prefix="/api")

FEATURED_JOBS = 3
DISABILITY_TYPES = (
    "Visual impairment", "Hearing impairment", "Mobility impairment", "Cognitive disability",
    "Speech disability", "Learning disability", "Mental health condition", "Chronic illness",
    "Autism spectrum disorder", "Down syndrome", "Epilepsy", "Multiple sclerosis",
    "Cerebral palsy", "Muscular dystrophy", "Spinal cord injury", "Amputation",
    "Deafblindness", "Blindness", "Deafness", "Intellectual disability",
    "Attention deficit hyperactivity disorder", "Post-traumatic stress disorder", "Bipolar disorder",
    "Schizophrenia", "Alzheimer's disease", "Parkinson's disease", "Stroke",
    "Diabetes-related disability", "Arthritis", "Chronic fatigue syndrome", "Fibromyalgia",
    "Respiratory disability", "Heart disease", "Cancer-related disability", "Other",
)


def sign_in_required(view):
    @wraps(view)
    def checked(*args, **kwargs):
        if current_user() is None:
            return api_error(401, "signed_out", "Please sign in")
        return view(*args, **kwargs)

    return checked


@api_jobs.route("/jobs")
@sign_in_required
def list_jobs():
    cursor = mysql.connection.cursor()
    result = search_jobs(cursor, request.args, current_user())
    cursor.close()
    return jsonify(result)


@api_jobs.route("/jobs/featured")
def list_featured_jobs():
    cursor = mysql.connection.cursor()
    jobs = featured_jobs(cursor, FEATURED_JOBS)
    cursor.close()
    return jsonify({"jobs": jobs})


@api_jobs.route("/jobs/filters")
@sign_in_required
def list_filters():
    return jsonify({"disability_types": DISABILITY_TYPES})


@api_jobs.route("/locations")
def list_locations():
    cursor = mysql.connection.cursor()
    locations = load_locations(cursor)
    cursor.close()
    language = "ar" if request.args.get("lang") == "ar" else "en"
    return jsonify({"governorates": grouped_locations(locations, language)})


@api_jobs.route("/map/cities")
def list_map_cities():
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT city, COUNT(*) FROM accessible_locations WHERE city IS NOT NULL GROUP BY city")
    counts = dict(cursor.fetchall())
    cursor.close()
    cities = [
        {"name": name, "places": counts.get(name, 0), "latitude": city["center"][0], "longitude": city["center"][1]}
        for name, city in CITIES.items()
    ]
    return jsonify({"cities": cities})


@api_jobs.route("/favorites/<int:job_id>", methods=["PUT", "DELETE"])
@client_header_required
@sign_in_required
def change_favorite(job_id):
    user = current_user()
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT 1 FROM job WHERE JobID = %s", (job_id,))
    if not cursor.fetchone():
        cursor.close()
        return api_error(404, "job_not_found", "Job not found")
    cursor.execute(
        "DELETE FROM favorites WHERE user_id = %s AND job_id = %s AND role = %s", (user["id"], job_id, user["role"])
    )
    if request.method == "PUT":
        cursor.execute(
            "INSERT INTO favorites (user_id, job_id, role) VALUES (%s, %s, %s)", (user["id"], job_id, user["role"])
        )
    mysql.connection.commit()
    cursor.close()
    return jsonify({"is_saved": request.method == "PUT"})
