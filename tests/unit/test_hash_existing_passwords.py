from scripts.hash_existing_passwords import hash_plain_text_passwords
from website.passwords import hash_password, is_password_hash, password_matches


def add_accounts(database):
    database.add("jobseeker", email="a@example.com", password="Pl4in!Text", phoneNumber="1")
    database.add("jobseeker", email="b@example.com", password="Pl4in!Text", phoneNumber="2")
    database.add("jobpublisher", email="c@example.com", password="Oth3r!Text", phoneNumber="3")


def passwords(database):
    return [row[0] for table in ("jobseeker", "jobpublisher") for row in database.rows(f"SELECT password FROM {table}")]


def test_hashes_every_plain_text_password(database):
    add_accounts(database)
    assert hash_plain_text_passwords(database) == {"jobseeker": 2, "jobpublisher": 1}
    stored = passwords(database)
    assert all(is_password_hash(password) for password in stored)
    assert password_matches(stored[0], "Pl4in!Text")
    assert password_matches(stored[2], "Oth3r!Text")


def test_running_again_changes_nothing(database):
    add_accounts(database)
    hash_plain_text_passwords(database)
    stored = passwords(database)
    assert hash_plain_text_passwords(database) == {"jobseeker": 0, "jobpublisher": 0}
    assert passwords(database) == stored


def test_keeps_existing_hashes(database):
    stored = hash_password("Pl4in!Text")
    database.add("jobseeker", email="a@example.com", password=stored)
    assert hash_plain_text_passwords(database) == {"jobseeker": 0, "jobpublisher": 0}
    assert passwords(database) == [stored]


def test_dry_run_changes_nothing(database):
    add_accounts(database)
    assert hash_plain_text_passwords(database, dry_run=True) == {"jobseeker": 2, "jobpublisher": 1}
    assert passwords(database) == ["Pl4in!Text", "Pl4in!Text", "Oth3r!Text"]
