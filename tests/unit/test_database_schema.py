from pathlib import Path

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


def test_jobseeker_schema_contains_no_rows():
    assert "INSERT INTO" not in read_dump(DATABASE_DIRECTORY / "abilityhire_jobseeker.sql")
