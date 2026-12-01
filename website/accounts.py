from .api_tokens import revoke_user_tokens
from .passwords import hash_stored_password, is_password_hash, password_matches

ACCOUNT_TABLES = {
    "seeker": ("jobseeker", "seekerID"),
    "publisher": ("jobpublisher", "PublisherID"),
}


def find_account_by_password(connection, email, password):
    cursor = connection.cursor()
    account = None
    for role, (table, id_column) in ACCOUNT_TABLES.items():
        cursor.execute(f"SELECT {id_column}, fname, password FROM {table} WHERE email = %s", (email,))
        row = cursor.fetchone()
        if row and password_matches(row[2], password):
            account_id, first_name, stored_password = row
            if not is_password_hash(stored_password):
                hash_stored_password(cursor, table, account_id, stored_password)
                connection.commit()
            account = {"id": account_id, "role": role, "first_name": first_name}
            break
    cursor.close()
    return account


def find_account(connection, account_id, role):
    if role not in ACCOUNT_TABLES:
        return None
    table, id_column = ACCOUNT_TABLES[role]
    cursor = connection.cursor()
    cursor.execute(f"SELECT fname FROM {table} WHERE {id_column} = %s", (account_id,))
    row = cursor.fetchone()
    cursor.close()
    return {"id": account_id, "role": role, "first_name": row[0]} if row else None


def sign_out_everywhere(cursor, contact_column, contact):
    if contact_column not in ("email", "phoneNumber"):
        raise ValueError("contact_column must be email or phoneNumber")
    for role, (table, id_column) in ACCOUNT_TABLES.items():
        cursor.execute(f"SELECT {id_column} FROM {table} WHERE {contact_column} = %s", (contact,))
        for (account_id,) in cursor.fetchall():
            revoke_user_tokens(cursor, account_id, role)
