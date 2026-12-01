import datetime
import re
import sqlite3
from pathlib import Path

MIGRATIONS = Path(__file__).parents[2] / "Database" / "migrations"
TABLES = """
    CREATE TABLE jobseeker (
        seekerID integer PRIMARY KEY AUTOINCREMENT, fname text, lname text, email text UNIQUE, password text,
        phoneNumber text UNIQUE, address text, city text, country text, gender text, disability_type text,
        disabilitydocument blob
    );
    CREATE TABLE jobpublisher (
        PublisherID integer PRIMARY KEY AUTOINCREMENT, fname text, lname text, email text UNIQUE, password text,
        phoneNumber text UNIQUE, address text, city text, country text, gender text, disability_type text
    );
    CREATE TABLE job (
        JobID integer PRIMARY KEY AUTOINCREMENT, PostingDate date, Salary real, City text, Status text,
        jobtitle text, jobdescription text, PublisherID integer, disability_type text
    );
    CREATE TABLE applyto (applytoDate date, seekerid integer, jobid integer);
    CREATE TABLE favorites (
        id integer PRIMARY KEY AUTOINCREMENT, user_id integer, job_id integer, role text, created_at text
    );
    CREATE TABLE notifications (
        id integer PRIMARY KEY AUTOINCREMENT, sender_id integer, receiver_id integer, job_id integer, message text,
        status text, timestamp datetime DEFAULT CURRENT_TIMESTAMP, type text
    );
    CREATE TABLE user_settings (
        setting_id integer PRIMARY KEY AUTOINCREMENT, seeker_id integer UNIQUE, publisher_id integer UNIQUE,
        font_size text DEFAULT '16px', notifications integer DEFAULT 1, dark_theme integer DEFAULT 0
    );
    CREATE TABLE accessible_locations (
        id integer PRIMARY KEY AUTOINCREMENT, name text, type text, features text, address text, latitude real,
        longitude real, phone_number text, opening_hours text, category text, city text, source text,
        source_place_id text, wheelchair_access text, last_synced_at text
    );
    CREATE TABLE password_resets (
        id integer PRIMARY KEY AUTOINCREMENT, email text, token text, expires_at datetime
    );
"""
sqlite3.register_converter("date", lambda value: datetime.date.fromisoformat(value.decode()))
sqlite3.register_converter("datetime", lambda value: datetime.datetime.fromisoformat(value.decode()))
SETTINGS_UPSERT = re.compile(r"ON DUPLICATE KEY UPDATE", re.IGNORECASE)


def to_sqlite(query):
    query = query.replace("%s", "?").replace("CURDATE()", "date('now')").replace("INSERT IGNORE", "INSERT OR IGNORE")
    if SETTINGS_UPSERT.search(query):
        conflict_column = "seeker_id" if "seeker_id" in query else "publisher_id"
        query = SETTINGS_UPSERT.sub(f"ON CONFLICT({conflict_column}) DO UPDATE SET", query)
        query = re.sub(r"VALUES\((\w+)\)", r"excluded.\1", query)
    return query


class AccountCursor:
    def __init__(self, database, as_dictionaries):
        self.database = database
        self.cursor = database.sqlite.cursor()
        self.as_dictionaries = as_dictionaries

    def execute(self, query, parameters=()):
        insert = re.search(r"INSERT INTO (\w+)", query)
        if insert and self.database.insert_error and insert.group(1) in ("jobseeker", "jobpublisher"):
            self.database.before_insert_error()
            raise self.database.insert_error
        values = tuple(str(value) if hasattr(value, "isoformat") else value for value in parameters)
        self.cursor.execute(to_sqlite(query), values)

    def row(self, values):
        if values is None or not self.as_dictionaries:
            return values
        return dict(zip([column[0] for column in self.cursor.description], values))

    def fetchone(self):
        return self.row(self.cursor.fetchone())

    def fetchall(self):
        return [self.row(values) for values in self.cursor.fetchall()]

    @property
    def rowcount(self):
        return self.cursor.rowcount

    @property
    def lastrowid(self):
        return self.cursor.lastrowid

    def close(self):
        self.cursor.close()


class AccountDatabase:
    def __init__(self):
        self.sqlite = sqlite3.connect(":memory:", detect_types=sqlite3.PARSE_DECLTYPES)
        self.connection = self
        self.insert_error = None
        self.before_insert_error = lambda: None
        self.sqlite.executescript(TABLES)
        for migration in sorted(MIGRATIONS.glob("*.sql")):
            statements = migration.read_text(encoding="utf-8")
            if "ALTER TABLE accessible_locations" not in statements and "AUTO_INCREMENT" not in statements and "DROP FOREIGN KEY" not in statements:
                self.sqlite.executescript(statements)

    def cursor(self, cursor_class=None):
        return AccountCursor(self, as_dictionaries=cursor_class is not None)

    def commit(self):
        self.sqlite.commit()

    def rollback(self):
        self.sqlite.rollback()

    def rows(self, query, parameters=()):
        return self.sqlite.execute(query, parameters).fetchall()

    def add(self, table, **values):
        columns = ", ".join(values)
        marks = ", ".join("?" for _ in values)
        row_id = self.sqlite.execute(f"INSERT INTO {table} ({columns}) VALUES ({marks})", tuple(values.values())).lastrowid
        self.commit()
        return row_id
