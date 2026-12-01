import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from .passwords import hash_password, password_matches

SIGNUP_LIFETIME = timedelta(hours=1)
MAX_REJECTED_SIGNUP_ATTEMPTS = 10
OTP_LIFETIME = timedelta(minutes=5)
MAX_OTP_ATTEMPTS = 5
RESET_REQUEST_PERIOD = timedelta(hours=1)
MAX_RESET_REQUESTS = 5
VERIFIED_RESET_LIFETIME = timedelta(minutes=15)


def current_time():
    return datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)


def new_token():
    return secrets.token_urlsafe(32)


def token_hash(token):
    return hashlib.sha256((token or "").encode()).hexdigest()


def save_pending_signup(connection, first_name, last_name, email, password, role):
    token = new_token()
    cursor = connection.cursor()
    cursor.execute("DELETE FROM pending_signups WHERE expires_at <= %s", (current_time(),))
    cursor.execute(
        "INSERT INTO pending_signups (token_hash, first_name, last_name, email, password_hash, role, expires_at)"
        " VALUES (%s, %s, %s, %s, %s, %s, %s)",
        (token_hash(token), first_name, last_name, email, hash_password(password), role,
         current_time() + SIGNUP_LIFETIME),
    )
    connection.commit()
    cursor.close()
    return token


def find_pending_signup(connection, token):
    cursor = connection.cursor()
    cursor.execute(
        "SELECT first_name, last_name, email, password_hash, role FROM pending_signups"
        " WHERE token_hash = %s AND expires_at > %s AND rejected_attempts < %s",
        (token_hash(token), current_time(), MAX_REJECTED_SIGNUP_ATTEMPTS),
    )
    row = cursor.fetchone()
    cursor.close()
    return dict(zip(("first_name", "last_name", "email", "password", "role"), row)) if row else None


def count_rejected_signup_attempt(connection, token):
    cursor = connection.cursor()
    cursor.execute(
        "UPDATE pending_signups SET rejected_attempts = rejected_attempts + 1 WHERE token_hash = %s",
        (token_hash(token),),
    )
    connection.commit()
    cursor.close()


def delete_pending_signup(cursor, token):
    cursor.execute("DELETE FROM pending_signups WHERE token_hash = %s", (token_hash(token),))


def save_pending_password_reset(connection, identifier):
    now = current_time()
    cursor = connection.cursor()
    cursor.execute(
        "DELETE FROM pending_password_resets WHERE requested_at <= %s AND expires_at <= %s",
        (now - RESET_REQUEST_PERIOD, now),
    )
    cursor.execute(
        "SELECT COUNT(*) FROM pending_password_resets WHERE identifier = %s AND requested_at > %s",
        (identifier, now - RESET_REQUEST_PERIOD),
    )
    if cursor.fetchone()[0] >= MAX_RESET_REQUESTS:
        connection.commit()
        cursor.close()
        return None, None
    token, otp = new_token(), str(secrets.randbelow(900000) + 100000)
    cursor.execute(
        "INSERT INTO pending_password_resets (token_hash, identifier, otp_hash, requested_at, expires_at)"
        " VALUES (%s, %s, %s, %s, %s)",
        (token_hash(token), identifier, hash_password(otp), now, now + OTP_LIFETIME),
    )
    connection.commit()
    cursor.close()
    return token, otp


def check_otp(connection, token, otp):
    now = current_time()
    cursor = connection.cursor()
    cursor.execute(
        "SELECT otp_hash, expires_at FROM pending_password_resets"
        " WHERE token_hash = %s AND verified_at IS NULL",
        (token_hash(token),),
    )
    row = cursor.fetchone()
    if row is None:
        cursor.close()
        return "missing"
    otp_hash, expires_at = row
    if expires_at <= now:
        cursor.close()
        return "expired"
    cursor.execute(
        "UPDATE pending_password_resets SET otp_attempts = otp_attempts + 1"
        " WHERE token_hash = %s AND otp_attempts < %s",
        (token_hash(token), MAX_OTP_ATTEMPTS),
    )
    attempt_allowed = cursor.rowcount == 1
    connection.commit()
    if not attempt_allowed:
        outcome = "too_many_attempts"
    elif not password_matches(otp_hash, otp):
        outcome = "incorrect"
    else:
        outcome = "verified"
        cursor.execute(
            "UPDATE pending_password_resets SET verified_at = %s, expires_at = %s WHERE token_hash = %s",
            (now, now + VERIFIED_RESET_LIFETIME, token_hash(token)),
        )
        connection.commit()
    cursor.close()
    return outcome


def find_verified_identifier(connection, token):
    cursor = connection.cursor()
    cursor.execute(
        "SELECT identifier FROM pending_password_resets"
        " WHERE token_hash = %s AND verified_at IS NOT NULL AND expires_at > %s",
        (token_hash(token), current_time()),
    )
    row = cursor.fetchone()
    cursor.close()
    return row[0] if row else None


def delete_pending_password_resets(cursor, identifier):
    cursor.execute("DELETE FROM pending_password_resets WHERE identifier = %s", (identifier,))
