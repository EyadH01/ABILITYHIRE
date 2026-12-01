#!/usr/bin/env python
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from website import create_app, mysql
from website.passwords import hash_stored_password, is_password_hash

ACCOUNT_TABLES = {"jobseeker": "seekerID", "jobpublisher": "PublisherID"}


def hash_plain_text_passwords(connection, dry_run=False):
    counts = {}
    cursor = connection.cursor()
    for table, id_column in ACCOUNT_TABLES.items():
        cursor.execute(f"SELECT {id_column}, password FROM {table}")
        plain_text_accounts = [row for row in cursor.fetchall() if not is_password_hash(row[1])]
        if not dry_run:
            for account_id, password in plain_text_accounts:
                hash_stored_password(cursor, table, account_id, password)
        counts[table] = len(plain_text_accounts)
    connection.commit()
    cursor.close()
    return counts


def parse_arguments(arguments=None):
    parser = argparse.ArgumentParser(description="Hash every password that is still stored as plain text")
    parser.add_argument("--dry-run", action="store_true", help="count the passwords without changing them")
    return parser.parse_args(arguments)


def main():
    arguments = parse_arguments()
    with create_app().app_context():
        counts = hash_plain_text_passwords(mysql.connection, arguments.dry_run)
    outcome = "to hash" if arguments.dry_run else "hashed"
    for table, count in counts.items():
        print(f"{table}: {count} passwords {outcome}")


if __name__ == "__main__":
    main()
