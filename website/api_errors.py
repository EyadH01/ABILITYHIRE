from flask import jsonify


def api_error(status, code, message, fields=None):
    error = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return jsonify({"error": error}), status


def invalid_fields(fields):
    return api_error(422, "invalid_fields", "Some fields need attention", fields)
