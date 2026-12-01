import pytest

from scripts.demo_data import DEMO_JOBS, DEMO_PUBLISHERS, DEMO_SEEKERS
from scripts.remove_demo_data import remove_demo_data
from scripts.seed_demo_data import seed
from website.passwords import is_password_hash, password_matches

PASSWORD = "Dem0!Password"


def count(database, table):
    return database.rows(f"SELECT COUNT(*) FROM {table}")[0][0]


def test_every_demo_account_is_clearly_fake():
    for account in DEMO_SEEKERS + DEMO_PUBLISHERS:
        assert account["email"].endswith("@example.com")
        assert account["fname"] == "Demo"
    assert all(job["jobtitle"].startswith("Demo: ") for job in DEMO_JOBS)


def test_every_demo_job_belongs_to_a_demo_publisher():
    emails = {publisher["email"] for publisher in DEMO_PUBLISHERS}
    assert {job["publisher"] for job in DEMO_JOBS} <= emails


def test_seed_adds_accounts_and_jobs_with_hashed_passwords(database):
    assert seed(database, PASSWORD) == {"accounts": 4, "jobs": len(DEMO_JOBS)}
    for table in ("jobseeker", "jobpublisher"):
        for (stored,) in database.rows(f"SELECT password FROM {table}"):
            assert is_password_hash(stored)
            assert password_matches(stored, PASSWORD)


def test_seeding_twice_adds_nothing(database):
    seed(database, PASSWORD)
    assert seed(database, "An0ther!Password") == {"accounts": 0, "jobs": 0}
    assert count(database, "job") == len(DEMO_JOBS)


@pytest.mark.parametrize(("email", "dashboard"), [
    ("demo.seeker1@example.com", "/seekerdashboard"),
    ("demo.publisher1@example.com", "/publisherdashboard"),
])
def test_demo_accounts_can_log_in(client, database, email, dashboard):
    seed(database, PASSWORD)
    assert client.post("/login", data={"email": email, "password": PASSWORD}).headers["Location"] == dashboard


def test_remove_deletes_only_demo_data(database):
    database.add("jobseeker", email="real@example.com", phoneNumber="1")
    publisher_id = database.add("jobpublisher", email="owner@example.com", phoneNumber="2")
    database.add("job", jobtitle="Demo: not a demo job", PublisherID=publisher_id)
    database.add("favorites", user_id=publisher_id, job_id=1, role="seeker")
    seed(database, PASSWORD)
    [(demo_seeker_id,)] = database.rows("SELECT seekerID FROM jobseeker WHERE email = 'demo.seeker1@example.com'")
    database.add("favorites", user_id=demo_seeker_id, job_id=1, role="seeker")
    assert remove_demo_data(database) == 4
    assert database.rows("SELECT email FROM jobseeker") == [("real@example.com",)]
    assert database.rows("SELECT email FROM jobpublisher") == [("owner@example.com",)]
    assert database.rows("SELECT jobtitle FROM job") == [("Demo: not a demo job",)]
    assert database.rows("SELECT user_id FROM favorites") == [(publisher_id,)]


def test_remove_without_demo_data_does_nothing(database):
    assert remove_demo_data(database) == 0
