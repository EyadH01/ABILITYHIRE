import re
from mimetypes import guess_type
from pathlib import Path

from flask import Blueprint, abort, current_app, get_flashed_messages, jsonify, request, send_from_directory
from werkzeug.exceptions import HTTPException

frontend = Blueprint("frontend", __name__)

FRONTEND_PATHS = [
    "/jobs",
    "/jobs/<int:job_id>",
    "/map",
    "/assistant",
    "/account",
    "/account/<section>",
    "/dashboard",
    "/applications",
    "/saved",
    "/post-job",
    "/my-jobs",
    "/my-jobs/<int:job_id>/edit",
    "/applicants",
]
MIGRATED_PAGES = [
    "/login",
    "/signup",
    "/seekerinfo",
    "/publisherinfo",
    "/forgot-password",
    "/forget_password",
    "/verify",
    "/reset-password-otp",
    "/reset_password/<token>",
]
ROOT_FILES = ["favicon.svg", "manifest.webmanifest", "sw.js", "registerSW.js"]
FILES_THAT_MUST_STAY_FRESH = {"index.html", "sw.js", "registerSW.js", "manifest.webmanifest"}
ENCODING_SUFFIXES = {"br": ".br", "gzip": ".gz"}
COMPRESSED_TYPES = (".js", ".css", ".html", ".svg", ".webmanifest")
DEFAULT_DIRECTORY = Path(__file__).parents[1] / "frontend" / "dist"


def frontend_directory():
    return Path(current_app.config.get("FRONTEND_DIRECTORY", DEFAULT_DIRECTORY))


def accepted_encoding(directory, name):
    for encoding, suffix in ENCODING_SUFFIXES.items():
        if request.accept_encodings[encoding] and (directory / f"{name}{suffix}").is_file():
            return encoding
    return None


def send_built_file(name):
    directory = frontend_directory()
    if ".." in Path(name).parts or not (directory / name).is_file():
        abort(404)
    encoding = accepted_encoding(directory, name)
    response = send_from_directory(directory, name + ENCODING_SUFFIXES.get(encoding, ""), mimetype=guess_type(name)[0])
    if encoding:
        response.headers["Content-Encoding"] = encoding
    if name.endswith(COMPRESSED_TYPES):
        response.vary.add("Accept-Encoding")
    if name in FILES_THAT_MUST_STAY_FRESH:
        response.headers["Cache-Control"] = "no-cache"
    elif name.startswith("assets/"):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


def serve_app(**_):
    return send_built_file("index.html")


@frontend.before_app_request
def serve_migrated_page():
    is_page_request = request.method in ("GET", "HEAD") and request.url_rule is not None
    if is_page_request and request.url_rule.rule in MIGRATED_PAGES and (frontend_directory() / "index.html").is_file():
        return serve_app()
    return None


@frontend.route("/legacy/", defaults={"path": ""}, methods=["GET", "POST"])
@frontend.route("/legacy/<path:path>", methods=["GET", "POST"])
def legacy_page(path):
    adapter = current_app.url_map.bind_to_environ(request.environ)
    try:
        endpoint, arguments = adapter.match(f"/{path}", method=request.method)
    except HTTPException:
        abort(404)
    if endpoint.split(".")[0] not in ("auth", "views"):
        abort(404)
    return current_app.ensure_sync(current_app.view_functions[endpoint])(**arguments)


@frontend.route("/api/messages")
def flashed_messages():
    messages = get_flashed_messages(with_categories=True)
    return jsonify({"messages": [{"tone": tone, "text": text} for tone, text in messages]})


for path in FRONTEND_PATHS:
    frontend.add_url_rule(path, endpoint=f"page_{re.sub(r'[^a-z]+', '_', path.strip('/'))}", view_func=serve_app)


@frontend.route("/assets/<path:name>")
def asset(name):
    return send_built_file(f"assets/{name}")


@frontend.route("/icons/<path:name>")
def icon(name):
    return send_built_file(f"icons/{name}")


@frontend.route("/workbox-<version>.js")
def workbox(version):
    return send_built_file(f"workbox-{version}.js")


def serve_root_file(name):
    return lambda: send_built_file(name)


for root_file in ROOT_FILES:
    frontend.add_url_rule(f"/{root_file}", endpoint=f"root_{root_file.replace('.', '_')}", view_func=serve_root_file(root_file))
