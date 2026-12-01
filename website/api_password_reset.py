from flask import Blueprint

from . import mysql
from .account_rules import EMAIL, password_problems, text_value
from .accounts import sign_out_everywhere
from .api_auth import client_header_required, json_object
from .api_errors import api_error, invalid_fields
from .auth import send_otp_email
from .passwords import hash_password
from .pending_accounts import (
    OTP_LIFETIME,
    check_otp,
    current_time,
    delete_pending_password_resets,
    find_verified_identifier,
    save_pending_password_reset,
)

api_password_reset = Blueprint("api_password_reset", __name__, url_prefix="/api/auth/password-reset")

CODE_ERRORS = {
    "missing": (410, "reset_expired", "Please request a new code"),
    "expired": (410, "code_expired", "The code has expired"),
    "too_many_attempts": (429, "too_many_attempts", "Too many incorrect codes. Please request a new one."),
    "incorrect": (422, "code_incorrect", "The code is not correct"),
}


def contact_column(identifier):
    return "email" if EMAIL.fullmatch(identifier) else "phoneNumber"


def account_exists(cursor, column, identifier):
    for table in ("jobseeker", "jobpublisher"):
        cursor.execute(f"SELECT 1 FROM {table} WHERE {column} = %s", (identifier,))
        if cursor.fetchone():
            return True
    return False


@api_password_reset.route("", methods=["POST"])
@client_header_required
def request_code():
    identifier = text_value(json_object(), "identifier")
    if not identifier:
        return invalid_fields({"identifier": "required"})
    column = contact_column(identifier)
    cursor = mysql.connection.cursor()
    exists = account_exists(cursor, column, identifier)
    cursor.close()
    if not exists:
        return invalid_fields({"identifier": "not_found"})
    if column == "phoneNumber":
        return invalid_fields({"identifier": "sms_not_available"})
    token, code = save_pending_password_reset(mysql.connection, identifier)
    if token is None:
        return api_error(429, "too_many_requests", "Too many requests. Please try again in one hour.")
    send_otp_email(identifier, code)
    return {"reset_token": token, "expires_in": int(OTP_LIFETIME.total_seconds())}, 201


@api_password_reset.route("/verify", methods=["POST"])
@client_header_required
def verify():
    data = json_object()
    code = text_value(data, "code")
    if not code:
        return invalid_fields({"code": "required"})
    outcome = check_otp(mysql.connection, text_value(data, "reset_token"), code)
    if outcome != "verified":
        return api_error(*CODE_ERRORS[outcome])
    return {"verified": True}


def save_password(cursor, column, identifier, password):
    password_hash = hash_password(password)
    for table in ("jobseeker", "jobpublisher"):
        cursor.execute(f"UPDATE {table} SET password = %s WHERE {column} = %s", (password_hash, identifier))
    sign_out_everywhere(cursor, column, identifier)


@api_password_reset.route("/confirm", methods=["POST"])
@client_header_required
def confirm():
    data = json_object()
    identifier = find_verified_identifier(mysql.connection, text_value(data, "reset_token"))
    if identifier is None:
        return api_error(410, "reset_expired", "Please request a new code")
    problems = password_problems(data)
    if problems:
        return invalid_fields(problems)
    cursor = mysql.connection.cursor()
    save_password(cursor, contact_column(identifier), identifier, data["password"])
    delete_pending_password_resets(cursor, identifier)
    mysql.connection.commit()
    cursor.close()
    return {"reset": True}


@api_password_reset.route("/link", methods=["POST"])
@client_header_required
def confirm_link():
    data = json_object()
    token = text_value(data, "token")
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT email FROM password_resets WHERE token = %s AND expires_at >= %s", (token, current_time()))
    row = cursor.fetchone()
    problems = password_problems(data)
    if row is None or problems:
        cursor.close()
        return invalid_fields(problems) if row else api_error(410, "reset_expired", "The link has expired")
    save_password(cursor, "email", row[0], data["password"])
    cursor.execute("DELETE FROM password_resets WHERE token = %s", (token,))
    mysql.connection.commit()
    cursor.close()
    return {"reset": True}
