#!/usr/bin/env python
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from website import create_app, mysql
from website.jordan_locations import load_locations, unmatched_cities


def job_cities(cursor):
    cursor.execute("SELECT DISTINCT City FROM job")
    return [row[0] for row in cursor.fetchall()]


def main():
    app = create_app()
    app.config["MYSQL_CHARSET"] = "utf8mb4"
    with app.app_context():
        cursor = mysql.connection.cursor()
        cities = job_cities(cursor)
        unmatched = unmatched_cities(load_locations(cursor), cities)
    print(f"{len(cities) - len(unmatched)} of {len(cities)} job cities are known")
    for city in unmatched:
        print(f"Not known: {city}")


if __name__ == "__main__":
    main()
