#!/usr/bin/env python
import argparse
import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.demo_data import DEMO_ACCOUNT_TABLES, DEMO_JOBS, find_account_id
from website import create_app, mysql
from website.passwords import hash_password


def add_missing_accounts(cursor, password_hash):
    added = 0
    for table, (_, _, accounts) in DEMO_ACCOUNT_TABLES.items():
        for account in accounts:
            if find_account_id(cursor, table, account["email"]):
                continue
            values = {**account, "password": password_hash, "country": "Jordan", "address": "Demo address"}
            columns, marks = ", ".join(values), ", ".join(["%s"] * len(values))
            cursor.execute(f"INSERT INTO {table} ({columns}) VALUES ({marks})", tuple(values.values()))
            added += 1
    return added


def add_missing_jobs(cursor):
    added = 0
    for job in DEMO_JOBS:
        publisher_id = find_account_id(cursor, "jobpublisher", job["publisher"])
        cursor.execute("SELECT JobID FROM job WHERE PublisherID = %s AND jobtitle = %s", (publisher_id, job["jobtitle"]))
        if cursor.fetchone():
            continue
        cursor.execute(
            "INSERT INTO job (PostingDate, Salary, City, Status, jobtitle, jobdescription, PublisherID, disability_type)"
            " VALUES (CURDATE(), %s, %s, %s, %s, %s, %s, %s)",
            (job["Salary"], job["City"], job["Status"], job["jobtitle"], job["jobdescription"], publisher_id,
             job["disability_type"]),
        )
        added += 1
    return added


def seed(connection, password):
    cursor = connection.cursor()
    accounts = add_missing_accounts(cursor, hash_password(password))
    jobs = add_missing_jobs(cursor)
    connection.commit()
    cursor.close()
    return {"accounts": accounts, "jobs": jobs}


def parse_arguments(arguments=None):
    parser = argparse.ArgumentParser(description="Add fake accounts and jobs for local development")
    parser.add_argument("--password", help="password of the new accounts (default: a random one, shown once)")
    return parser.parse_args(arguments)


def main():
    password = parse_arguments().password or f"Aa1!{secrets.token_urlsafe(12)}"
    app = create_app()
    app.config["MYSQL_CHARSET"] = "utf8mb4"
    with app.app_context():
        added = seed(mysql.connection, password)
    print(f"Added {added['accounts']} accounts and {added['jobs']} jobs")
    if added["accounts"]:
        print(f"Password of the new accounts: {password}")


if __name__ == "__main__":
    main()
