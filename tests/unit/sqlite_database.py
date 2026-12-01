import re
import sqlite3
from pathlib import Path

DATABASE_DIRECTORY = Path(__file__).parents[2] / "Database"
MIGRATION = DATABASE_DIRECTORY / "migrations" / "001_accessible_locations_sources.sql"
LOCATIONS_MIGRATION = DATABASE_DIRECTORY / "migrations" / "008_jordan_locations.sql"
ORIGINAL_TABLE = """
    CREATE TABLE accessible_locations (
        id integer PRIMARY KEY AUTOINCREMENT,
        name varchar(255) NOT NULL,
        type varchar(100) NOT NULL,
        features text,
        address varchar(255) DEFAULT NULL,
        latitude double NOT NULL,
        longitude double NOT NULL,
        phone_number varchar(50) DEFAULT NULL,
        opening_hours varchar(255) DEFAULT NULL
    )
"""
MANUAL_ROWS = [
    ("مركز يدوي", "rehabilitation", "دعم حركي, مدخل خاص", "Amman", 31.95, 35.91, "06", "9-5"),
    ("أكاديمية المكفوفين", "education, visual impairment", "تعليم برايل", "Tabarbour", 32.01, 35.93, None, None),
]


class SqliteCursor:
    def __init__(self, cursor):
        self.cursor = cursor

    def execute(self, query, parameters=()):
        self.cursor.execute(re.sub("%s", "?", query), tuple(str(p) if hasattr(p, "isoformat") else p for p in parameters))

    def fetchall(self):
        return self.cursor.fetchall()

    def fetchone(self):
        return self.cursor.fetchone()

    def close(self):
        self.cursor.close()


class SqliteDatabase:
    def __init__(self):
        self.sqlite = sqlite3.connect(":memory:")
        self.connection = self
        self.sqlite.execute(ORIGINAL_TABLE)
        self.sqlite.executescript(LOCATIONS_MIGRATION.read_text(encoding="utf-8"))
        self.sqlite.executemany(
            "INSERT INTO accessible_locations"
            " (name, type, features, address, latitude, longitude, phone_number, opening_hours)"
            " VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            MANUAL_ROWS,
        )

    def migrate(self):
        self.sqlite.executescript(MIGRATION.read_text(encoding="utf-8"))

    def cursor(self):
        return SqliteCursor(self.sqlite.cursor())

    def commit(self):
        self.sqlite.commit()

    def rows(self, query):
        return self.sqlite.execute(query).fetchall()
