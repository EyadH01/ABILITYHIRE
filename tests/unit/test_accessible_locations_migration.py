import re

import pytest
from sqlite_database import MANUAL_ROWS, MIGRATION, SqliteDatabase

ORIGINAL_QUERY = """
    SELECT name, type, features, address, latitude, longitude, phone_number, opening_hours
    FROM accessible_locations
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL
"""


@pytest.fixture
def database():
    migrated = SqliteDatabase()
    migrated.migrate()
    return migrated


def test_original_rows_and_query_are_unchanged(database):
    assert database.rows(ORIGINAL_QUERY) == MANUAL_ROWS


def test_existing_rows_become_manual(database):
    assert database.rows("SELECT DISTINCT source, category, city FROM accessible_locations") == [("manual", None, None)]


def test_original_insert_still_works(database):
    database.sqlite.execute(
        "INSERT INTO accessible_locations (name, type, features, address, latitude, longitude)"
        " VALUES ('Center', 'visual', NULL, 'Irbid', 32.5, 35.8)"
    )
    assert database.rows("SELECT source FROM accessible_locations WHERE name = 'Center'") == [("manual",)]


def test_migration_only_adds_nullable_columns_and_indexes():
    statements = [line for line in MIGRATION.read_text(encoding="utf-8").split(";") if line.strip()]
    for statement in statements:
        assert re.match(r"\s*(ALTER TABLE \w+ ADD COLUMN|CREATE (UNIQUE )?INDEX)", statement)
        assert "NOT NULL" not in statement
