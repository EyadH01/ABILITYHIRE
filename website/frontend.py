from pathlib import Path

from flask import Blueprint, abort, current_app, send_from_directory

frontend = Blueprint("frontend", __name__)

FRONTEND_PATHS = ["/jobs", "/jobs/<int:job_id>", "/map", "/assistant", "/account"]
ROOT_FILES = ["favicon.svg", "manifest.webmanifest", "sw.js", "registerSW.js"]
FILES_THAT_MUST_STAY_FRESH = {"index.html", "sw.js", "registerSW.js", "manifest.webmanifest"}
DEFAULT_DIRECTORY = Path(__file__).parents[1] / "frontend" / "dist"


def send_built_file(name):
    directory = Path(current_app.config.get("FRONTEND_DIRECTORY", DEFAULT_DIRECTORY))
    if ".." in Path(name).parts or not (directory / name).is_file():
        abort(404)
    response = send_from_directory(directory, name)
    if name in FILES_THAT_MUST_STAY_FRESH:
        response.headers["Cache-Control"] = "no-cache"
    elif name.startswith("assets/"):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


def serve_app(**_):
    return send_built_file("index.html")


for path in FRONTEND_PATHS:
    frontend.add_url_rule(path, endpoint=f"page_{path.strip('/').split('/<')[0]}_{path.count('/')}", view_func=serve_app)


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
