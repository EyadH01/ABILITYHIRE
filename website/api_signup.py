from flask import Blueprint, request
from MySQLdb import IntegrityError

from . import mysql
from .account_rules import MAX_DOCUMENT_BYTES, contact_problems, document_problem, signup_problems, text_value
from .api_auth import client_header_required, json_object, token_response
from .api_errors import api_error, invalid_fields
from .api_tokens import create_refresh_token
from .pending_accounts import (
    count_rejected_signup_attempt,
    delete_pending_signup,
    find_pending_signup,
    save_pending_signup,
)

api_signup = Blueprint("api_signup", __name__, url_prefix="/api/auth/signup")

MAX_REQUEST_BYTES = MAX_DOCUMENT_BYTES + 1024 * 1024
CONTACT_COLUMNS = ("address", "city", "country", "gender")


def is_registered(connection, column, value):
    cursor = connection.cursor()
    cursor.execute(f"SELECT 1 FROM jobseeker WHERE {column} = %s", (value,))
    found = cursor.fetchone()
    if not found:
        cursor.execute(f"SELECT 1 FROM jobpublisher WHERE {column} = %s", (value,))
        found = cursor.fetchone()
    cursor.close()
    return bool(found)


def taken_fields(connection, email, phone):
    fields = {}
    if is_registered(connection, "email", email):
        fields["email"] = "taken"
    if is_registered(connection, "phoneNumber", phone):
        fields["phone"] = "taken"
    return fields


@api_signup.route("", methods=["POST"])
@client_header_required
def start():
    data = json_object()
    problems = signup_problems(data)
    email = text_value(data, "email")
    if "email" not in problems and is_registered(mysql.connection, "email", email):
        problems["email"] = "taken"
    if problems:
        return invalid_fields(problems)
    token = save_pending_signup(
        mysql.connection, text_value(data, "firstName"), text_value(data, "lastName"), email, data["password"], data["role"]
    )
    return {"signup_token": token, "role": data["role"]}, 201


def add_account(cursor, pending, contact, document):
    values = {
        "fname": pending["first_name"],
        "lname": pending["last_name"],
        "email": pending["email"],
        "password": pending["password"],
        "phoneNumber": contact["phone"],
        **{column: contact[column] for column in CONTACT_COLUMNS},
    }
    table = "jobpublisher"
    if pending["role"] == "seeker":
        table = "jobseeker"
        values.update(disability_type=contact["disabilityType"], disabilitydocument=document)
    columns, marks = ", ".join(values), ", ".join(["%s"] * len(values))
    cursor.execute(f"INSERT INTO {table} ({columns}) VALUES ({marks})", tuple(values.values()))
    return cursor.lastrowid


@api_signup.route("/details", methods=["POST"])
@client_header_required
def finish():
    request.max_content_length = MAX_REQUEST_BYTES
    token = request.form.get("signup_token", "")
    pending = find_pending_signup(mysql.connection, token)
    if pending is None:
        return api_error(410, "signup_expired", "Please start again")
    fields = ("phone", "address", "city", "country", "gender", "disabilityType")
    contact = {field: text_value(request.form, field) for field in fields}
    problems = contact_problems(contact, pending["role"])
    document = None
    if pending["role"] == "seeker":
        upload = request.files.get("document")
        document = upload.read() if upload else None
        problem = document_problem(upload.filename if upload else "", document)
        if problem:
            problems["document"] = problem
    if not problems:
        problems = taken_fields(mysql.connection, pending["email"], contact["phone"])
        if problems:
            count_rejected_signup_attempt(mysql.connection, token)
    if problems:
        return invalid_fields(problems)

    cursor = mysql.connection.cursor()
    try:
        account_id = add_account(cursor, pending, contact, document)
        delete_pending_signup(cursor, token)
        mysql.connection.commit()
    except IntegrityError:
        mysql.connection.rollback()
        count_rejected_signup_attempt(mysql.connection, token)
        problems = taken_fields(mysql.connection, pending["email"], contact["phone"])
        if not problems:
            raise
        return invalid_fields(problems)
    finally:
        cursor.close()
    user = {"id": account_id, "role": pending["role"], "first_name": pending["first_name"]}
    return token_response(user, create_refresh_token(mysql.connection, user))
