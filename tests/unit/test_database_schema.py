from pathlib import Path

import pytest

DATABASE_DIRECTORY = Path(__file__).parents[2] / "Database"
JOBSEEKER_COLUMNS = {
    "seekerID",
    "fname",
    "lname",
    "email",
    "password",
    "phoneNumber",
    "address",
    "city",
    "country",
    "gender",
    "disability_type",
    "disabilitydocument",
}


def read_dump(path):
    return path.read_bytes().decode("utf-8")


def test_jobseeker_schema_has_every_column_the_application_uses():
    schema = read_dump(DATABASE_DIRECTORY / "abilityhire_jobseeker.sql")
    assert all(f"`{column}`" in schema for column in JOBSEEKER_COLUMNS)


@pytest.mark.parametrize("table", ["jobseeker", "jobpublisher", "job"])
def test_account_and_job_schemas_contain_no_rows(table):
    schema = read_dump(DATABASE_DIRECTORY / f"abilityhire_{table}.sql")
    assert f"CREATE TABLE `{table}`" in schema
    assert "INSERT INTO" not in schema


def test_there_is_no_full_database_backup():
    assert not (DATABASE_DIRECTORY.parent / "database_backup.sql").exists()


def test_dumps_use_a_collation_supported_by_mariadb_and_mysql():
    incompatible = [path.name for path in DATABASE_DIRECTORY.glob("*.sql") if "utf8mb4_0900_ai_ci" in read_dump(path)]
    assert incompatible == []
