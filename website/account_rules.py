import re

EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
PASSWORD_REQUIREMENTS = (r".{8,}", r"[A-Z]", r"[a-z]", r"[0-9]", r'[!@#$%^&*(),.?":{}|<>]')
GENDERS = ("male", "female")
SEEKER_DISABILITY_TYPES = ("visual", "hearing", "mobility", "cognitive", "other")
DOCUMENT_SIGNATURES = {
    ".jpg": b"\xff\xd8\xff",
    ".jpeg": b"\xff\xd8\xff",
    ".png": b"\x89PNG\r\n\x1a\n",
    ".pdf": b"%PDF-",
}
MAX_DOCUMENT_BYTES = 10 * 1024 * 1024
MAX_LENGTHS = {"firstName": 50, "lastName": 50, "email": 255, "phone": 15, "address": 255, "city": 255, "country": 100}


def is_strong_password(password):
    return all(re.search(requirement, password) for requirement in PASSWORD_REQUIREMENTS)


def text_value(data, field):
    value = data.get(field)
    return value.strip() if isinstance(value, str) else ""


def required_text_problems(data, fields):
    problems = {}
    for field in fields:
        value = text_value(data, field)
        if not value:
            problems[field] = "required"
        elif len(value) > MAX_LENGTHS.get(field, 255):
            problems[field] = "too_long"
    return problems


def password_problems(data):
    password, repeated = data.get("password"), data.get("repeatPassword")
    if not isinstance(password, str) or not password:
        return {"password": "required"}
    if not is_strong_password(password):
        return {"password": "weak"}
    if password != repeated:
        return {"repeatPassword": "mismatch"}
    return {}


def signup_problems(data):
    problems = required_text_problems(data, ("firstName", "lastName", "email"))
    if "email" not in problems and not EMAIL.fullmatch(text_value(data, "email")):
        problems["email"] = "invalid"
    if data.get("role") not in ("seeker", "publisher"):
        problems["role"] = "required"
    return {**problems, **password_problems(data)}


def contact_problems(data, role):
    problems = required_text_problems(data, ("phone", "address", "city", "country"))
    if data.get("gender") not in GENDERS:
        problems["gender"] = "required"
    if role == "seeker" and data.get("disabilityType") not in SEEKER_DISABILITY_TYPES:
        problems["disabilityType"] = "required"
    return problems


def document_problem(filename, content):
    if not filename or not content:
        return "required"
    extension = next((known for known in DOCUMENT_SIGNATURES if filename.lower().endswith(known)), None)
    if extension is None or not content.startswith(DOCUMENT_SIGNATURES[extension]):
        return "wrong_type"
    if len(content) > MAX_DOCUMENT_BYTES:
        return "too_large"
    return None
