from functools import wraps

from flask import Blueprint, jsonify, request

from . import mysql
from .api_auth import client_header_required, current_user
from .api_errors import api_error
from .api_jobs import sign_in_required
from .applications import ApplicationNotFound, StatusNotAllowed, withdraw_application
from .seeker_records import (
    IN_PROGRESS,
    count_applications,
    count_saved_jobs,
    count_unread_notifications,
    latest_applications,
    list_applications,
    list_saved_jobs,
    recommended_jobs,
)

api_seeker = Blueprint("api_seeker", __name__, url_prefix="/api")

LATEST_APPLICATIONS = 3
RECOMMENDED_JOBS = 3


def seeker_required(view):
    @wraps(view)
    @sign_in_required
    def checked(*args, **kwargs):
        if current_user()["role"] != "seeker":
            return api_error(403, "seekers_only", "Only job seekers can do this")
        return view(*args, **kwargs)

    return checked


@api_seeker.route("/seeker/dashboard")
@seeker_required
def show_dashboard():
    user = current_user()
    cursor = mysql.connection.cursor()
    dashboard = {
        "applications": count_applications(cursor, user["id"]),
        "in_progress": count_applications(cursor, user["id"], IN_PROGRESS),
        "saved_jobs": count_saved_jobs(cursor, user),
        "unread_notifications": count_unread_notifications(cursor, user),
        "latest_applications": latest_applications(cursor, user["id"], LATEST_APPLICATIONS),
    }
    cursor.close()
    return jsonify(dashboard)


@api_seeker.route("/seeker/recommended-jobs")
@seeker_required
def show_recommended_jobs():
    cursor = mysql.connection.cursor()
    result = recommended_jobs(cursor, current_user(), RECOMMENDED_JOBS)
    cursor.close()
    return jsonify(result)


@api_seeker.route("/applications")
@seeker_required
def show_applications():
    cursor = mysql.connection.cursor()
    result = list_applications(
        cursor, current_user()["id"], request.args.get("status"), request.args.get("page", "1")
    )
    cursor.close()
    return jsonify(result)


@api_seeker.route("/applications/<int:job_id>/withdraw", methods=["POST"])
@client_header_required
@seeker_required
def withdraw(job_id):
    cursor = mysql.connection.cursor()
    try:
        withdraw_application(cursor, current_user()["id"], job_id)
    except ApplicationNotFound:
        return api_error(404, "application_not_found", "Application not found")
    except StatusNotAllowed:
        return api_error(409, "application_final", "This application can no longer be withdrawn")
    finally:
        cursor.close()
    mysql.connection.commit()
    return jsonify({"status": "withdrawn"})


@api_seeker.route("/saved-jobs")
@sign_in_required
def show_saved_jobs():
    cursor = mysql.connection.cursor()
    result = list_saved_jobs(cursor, current_user(), request.args.get("page", "1"))
    cursor.close()
    return jsonify(result)
