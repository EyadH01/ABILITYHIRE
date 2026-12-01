#!/usr/bin/env python
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.demo_data import DEMO_ACCOUNT_TABLES, find_account_id
from website import create_app, mysql


def remove_demo_data(connection):
    removed = 0
    cursor = connection.cursor()
    for table, (id_column, role, accounts) in DEMO_ACCOUNT_TABLES.items():
        for account in accounts:
            account_id = find_account_id(cursor, table, account["email"])
            if account_id is None:
                continue
            cursor.execute("DELETE FROM favorites WHERE user_id = %s AND role = %s", (account_id, role))
            if table == "jobpublisher":
                cursor.execute("DELETE FROM job WHERE PublisherID = %s", (account_id,))
            cursor.execute(f"DELETE FROM {table} WHERE {id_column} = %s", (account_id,))
            removed += 1
    connection.commit()
    cursor.close()
    return removed


def main():
    with create_app().app_context():
        removed = remove_demo_data(mysql.connection)
    print(f"Removed {removed} demo accounts and everything that belongs to them")


if __name__ == "__main__":
    main()
