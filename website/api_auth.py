from functools import wraps

from flask import Blueprint, current_app, g, jsonify, request, session

from . import mysql
from .accounts import find_account, find_account_by_password
from .api_tokens import (
    ACCESS_TOKEN_SECONDS,
    REFRESH_TOKEN_LIFETIME,
    create_access_token,
    create_refresh_token,
    read_access_token,
    revoke_refresh_token,
    use_refresh_token,
)

api_auth = Blueprint("api_auth", __name__, url_prefix="/api/auth")

CLIENT_HEADER = "X-AbilityHire-Client"
ACCESS_COOKIE = "access_token"
REFRESH_COOKIE = "refresh_token"
INVALID_CREDENTIALS = "Invalid email or password."


def api_error(status, code, message):
    return jsonify({"error": {"code": code, "message": message}}), status


def json_object():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def is_native_client():
    return request.headers.get(CLIENT_HEADER) == "native"


def read_current_user():
    authorization = request.headers.get("Authorization", "")
    if authorization.startswith("Bearer "):
        return read_access_token(current_app.secret_key, authorization.removeprefix("Bearer "))
    if "user_id" in session:
        return {"id": session["user_id"], "role": session.get("role")}
    token = request.cookies.get(ACCESS_COOKIE)
    return read_access_token(current_app.secret_key, token) if token else None


def current_user():
    if "current_user" not in g:
        g.current_user = read_current_user()
    return g.current_user


def client_header_required(view):
    @wraps(view)
    def checked(*args, **kwargs):
        if request.headers.get(CLIENT_HEADER) not in ("web", "native"):
            return api_error(403, "client_header_missing", f"The {CLIENT_HEADER} header is required")
        return view(*args, **kwargs)

    return checked


def set_token_cookie(response, name, token, path, seconds):
    response.set_cookie(
        name, token, max_age=seconds, path=path, httponly=True, samesite="Lax", secure=request.is_secure
    )


def token_response(user, refresh_token):
    access_token = create_access_token(current_app.secret_key, user)
    body = {"user": user}
    if is_native_client():
        body.update(access_token=access_token, refresh_token=refresh_token)
        return jsonify(body)
    response = jsonify(body)
    set_token_cookie(response, ACCESS_COOKIE, access_token, "/", ACCESS_TOKEN_SECONDS)
    set_token_cookie(
        response, REFRESH_COOKIE, refresh_token, "/api/auth", int(REFRESH_TOKEN_LIFETIME.total_seconds())
    )
    session["user_id"] = user["id"]
    session["role"] = user["role"]
    session["basic_info"] = {"first_name": user["first_name"]}
    return response


def submitted_refresh_token():
    if is_native_client():
        token = json_object().get("refresh_token")
        return token if isinstance(token, str) else None
    return request.cookies.get(REFRESH_COOKIE)


@api_auth.route("/login", methods=["POST"])
@client_header_required
def login():
    data = json_object()
    email, password = data.get("email"), data.get("password")
    if not (isinstance(email, str) and isinstance(password, str) and email and password):
        return api_error(400, "missing_fields", "Email and password are required")
    user = find_account_by_password(mysql.connection, email, password)
    if user is None:
        return api_error(401, "invalid_credentials", INVALID_CREDENTIALS)
    return token_response(user, create_refresh_token(mysql.connection, user))


@api_auth.route("/refresh", methods=["POST"])
@client_header_required
def refresh():
    token = submitted_refresh_token()
    used = use_refresh_token(mysql.connection, token) if token else None
    user = find_account(mysql.connection, used["id"], used["role"]) if used else None
    if user is None:
        return api_error(401, "signed_out", "Please sign in again")
    return token_response(user, create_refresh_token(mysql.connection, user, used["family_id"]))


@api_auth.route("/logout", methods=["POST"])
@client_header_required
def logout():
    token = submitted_refresh_token()
    if token:
        revoke_refresh_token(mysql.connection, token)
    session.clear()
    response = current_app.response_class(status=204)
    response.delete_cookie(ACCESS_COOKIE, path="/")
    response.delete_cookie(REFRESH_COOKIE, path="/api/auth")
    return response


@api_auth.route("/me")
def me():
    user = current_user()
    account = find_account(mysql.connection, user["id"], user["role"]) if user else None
    return jsonify({"user": account, "can_restore": REFRESH_COOKIE in request.cookies})
