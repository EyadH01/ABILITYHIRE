import pytest

from website import applications
from website.applications import ApplicationNotFound, StatusNotAllowed, change_status_as_publisher, withdraw_application


@pytest.fixture
def add_application(database):
    database.add("jobseeker", fname="S", phoneNumber="1")
    database.add("jobpublisher", fname="P", phoneNumber="2")
    job_id = database.add("job", jobtitle="Tester", PublisherID=1, Status="Open", City="Amman", Salary=1,
                          PostingDate="2026-01-01")

    def add(status="submitted"):
        database.add("applyto", seekerid=1, jobid=job_id, applytoDate="2026-01-01", status=status)
        return job_id

    return add


def status(database):
    return database.rows("SELECT status FROM applyto")[0][0]


def notifications(database):
    return database.rows("SELECT sender_id, receiver_id, receiver_role, type, status FROM notifications")


def test_old_applications_are_submitted(database, add_application):
    database.add("applyto", seekerid=9, jobid=9, applytoDate="2026-01-01")
    assert status(database) == "submitted"


@pytest.mark.parametrize("old", [s for s in applications.APPLICATION_STATUSES if s != "withdrawn"])
@pytest.mark.parametrize("new", applications.PUBLISHER_STATUSES)
def test_publishers_move_applications(database, add_application, old, new):
    job_id = add_application(old)
    if old == new:
        with pytest.raises(StatusNotAllowed):
            change_status_as_publisher(database.cursor(), 1, 1, job_id, new)
        return
    change_status_as_publisher(database.cursor(), 1, 1, job_id, new)
    assert status(database) == new
    assert notifications(database) == [(1, 1, "seeker", f"status_{new}", "unread")]


@pytest.mark.parametrize("new", ["submitted", "withdrawn", "unknown", ""])
def test_publishers_cannot_use_other_statuses(database, add_application, new):
    job_id = add_application()
    with pytest.raises(StatusNotAllowed):
        change_status_as_publisher(database.cursor(), 1, 1, job_id, new)
    assert (status(database), notifications(database)) == ("submitted", [])


def test_publishers_cannot_change_a_withdrawn_application(database, add_application):
    job_id = add_application("withdrawn")
    with pytest.raises(StatusNotAllowed):
        change_status_as_publisher(database.cursor(), 1, 1, job_id, "viewed")


@pytest.mark.parametrize(("publisher", "seeker", "job"), [(2, 1, 1), (1, 2, 1), (1, 1, 2)])
def test_publishers_only_reach_their_own_applications(database, add_application, publisher, seeker, job):
    add_application()
    with pytest.raises(ApplicationNotFound):
        change_status_as_publisher(database.cursor(), publisher, seeker, job, "viewed")


@pytest.mark.parametrize("old", ["submitted", "viewed", "shortlisted", "interview"])
def test_seekers_withdraw(database, add_application, old):
    job_id = add_application(old)
    withdraw_application(database.cursor(), 1, job_id)
    assert status(database) == "withdrawn"
    assert notifications(database) == [(1, 1, "publisher", "withdrawn", "unread")]


@pytest.mark.parametrize("old", applications.FINAL_STATUSES)
def test_final_applications_cannot_be_withdrawn(database, add_application, old):
    job_id = add_application(old)
    with pytest.raises(StatusNotAllowed):
        withdraw_application(database.cursor(), 1, job_id)
    assert status(database) == old


def test_seekers_only_withdraw_their_own(database, add_application):
    job_id = add_application()
    with pytest.raises(ApplicationNotFound):
        withdraw_application(database.cursor(), 2, job_id)


@pytest.mark.parametrize(("column", "act"), [
    ("seeker_id", lambda c, j: change_status_as_publisher(c, 1, 1, j, "viewed")),
    ("publisher_id", lambda c, j: withdraw_application(c, 1, j)),
])
def test_people_who_turned_notifications_off_get_none(database, add_application, column, act):
    job_id = add_application()
    database.add("user_settings", **{column: 1, "notifications": 0})
    act(database.cursor(), job_id)
    assert notifications(database) == []
