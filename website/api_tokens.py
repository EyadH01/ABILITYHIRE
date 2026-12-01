import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from itsdangerous import BadSignature, URLSafeTimedSerializer

ACCESS_TOKEN_SECONDS = 15 * 60
REFRESH_TOKEN_LIFETIME = timedelta(days=30)
ACCESS_TOKEN_SALT = "abilityhire-access-token"


def current_time():
    return datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def create_access_token(secret_key, user):
    return URLSafeTimedSerializer(secret_key, salt=ACCESS_TOKEN_SALT).dumps([user["id"], user["role"]])


def read_access_token(secret_key, token):
    serializer = URLSafeTimedSerializer(secret_key, salt=ACCESS_TOKEN_SALT)
    try:
        user_id, role = serializer.loads(token, max_age=ACCESS_TOKEN_SECONDS)
    except BadSignature:
        return None
    return {"id": user_id, "role": role}


def create_refresh_token(connection, user, family_id=None):
    token = secrets.token_urlsafe(48)
    cursor = connection.cursor()
    cursor.execute("DELETE FROM refresh_tokens WHERE expires_at <= %s", (current_time(),))
    cursor.execute(
        "INSERT INTO refresh_tokens (token_hash, family_id, user_id, user_role, expires_at) VALUES (%s, %s, %s, %s, %s)",
        (token_hash(token), family_id or str(uuid.uuid4()), user["id"], user["role"],
         current_time() + REFRESH_TOKEN_LIFETIME),
    )
    connection.commit()
    cursor.close()
    return token


def use_refresh_token(connection, token):
    now = current_time()
    cursor = connection.cursor()
    cursor.execute(
        "SELECT family_id, user_id, user_role FROM refresh_tokens WHERE token_hash = %s AND expires_at > %s",
        (token_hash(token), now),
    )
    row = cursor.fetchone()
    if row is None:
        cursor.close()
        return None
    family_id, user_id, role = row
    cursor.execute(
        "UPDATE refresh_tokens SET used_at = %s WHERE token_hash = %s AND used_at IS NULL", (now, token_hash(token))
    )
    is_first_use = cursor.rowcount == 1
    if not is_first_use:
        cursor.execute("DELETE FROM refresh_tokens WHERE family_id = %s", (family_id,))
    connection.commit()
    cursor.close()
    return {"id": user_id, "role": role, "family_id": family_id} if is_first_use else None


def revoke_refresh_token(connection, token):
    cursor = connection.cursor()
    cursor.execute("SELECT family_id FROM refresh_tokens WHERE token_hash = %s", (token_hash(token),))
    row = cursor.fetchone()
    if row:
        cursor.execute("DELETE FROM refresh_tokens WHERE family_id = %s", (row[0],))
        connection.commit()
    cursor.close()


def revoke_user_tokens(cursor, user_id, role):
    cursor.execute("DELETE FROM refresh_tokens WHERE user_id = %s AND user_role = %s", (user_id, role))
