import hmac
import re

from werkzeug.security import check_password_hash, generate_password_hash

PASSWORD_HASH = re.compile(r"(scrypt:\d+:\d+:\d+|pbkdf2:\w+:\d+)\$[^$]+\$[0-9a-f]+")


def hash_password(password):
    return generate_password_hash(password, method="scrypt")


def is_password_hash(stored_password):
    return PASSWORD_HASH.fullmatch(stored_password) is not None


def password_matches(stored_password, password):
    if is_password_hash(stored_password):
        return check_password_hash(stored_password, password)
    return hmac.compare_digest(stored_password.encode(), password.encode())


def hash_stored_password(cursor, account_table, account_id, stored_password):
    id_column = {"jobseeker": "seekerID", "jobpublisher": "PublisherID"}[account_table]
    cursor.execute(
        f"UPDATE {account_table} SET password = %s WHERE {id_column} = %s AND password = %s",
        (hash_password(stored_password), account_id, stored_password),
    )
