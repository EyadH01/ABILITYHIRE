import pytest

JOB_TITLE = "TEST_Job"


@pytest.fixture
def job(database):
    database.add("jobseeker", fname="TEST_Seeker", city="Amman", phoneNumber="1")
    publisher_id = database.add("jobpublisher", fname="TEST_Publisher", phoneNumber="2")
    return database.add("job", jobtitle=JOB_TITLE, PublisherID=publisher_id, PostingDate="2026-01-01", Salary=500,
                        City="Amman", Status="Open")


def sign_in(client, role, user_id=1):
    with client.session_transaction() as session:
        session.clear()
        session.update(user_id=user_id, role=role)


def apply(client, job_id):
    sign_in(client, "seeker")
    return client.post("/apply_job", data={"job_id": job_id})


def flashed(client):
    with client.session_transaction() as session:
        return session["_flashes"]


def notifications(database):
    return database.rows(
        "SELECT sender_id, receiver_id, receiver_role, job_id, message, status, type FROM notifications")


def test_applying_notifies_the_publisher(client, database, job):
    assert apply(client, job).headers["Location"] == "/seekerdashboard"
    assert flashed(client) == [("success", "Application submitted successfully!")]
    assert notifications(database) == [
        (1, 1, "publisher", job, f"New application received for your job: {JOB_TITLE}", "unread", "apply")]
    sign_in(client, "publisher")
    assert client.get("/notifications/count").get_json() == {"unread_count": 1}
    assert f"New application received for your job: {JOB_TITLE}" in client.get("/notifications").get_data(as_text=True)


def test_applying_twice_notifies_once(client, database, job):
    apply(client, job)
    apply(client, job)
    assert len(notifications(database)) == 1
    assert len(database.rows("SELECT * FROM applyto")) == 1


@pytest.mark.parametrize(("enabled", "count"), [(0, 0), (1, 1)])
def test_the_notification_setting_of_the_publisher_is_respected(client, database, job, enabled, count):
    database.add("user_settings", publisher_id=1, notifications=enabled)
    apply(client, job)
    assert len(notifications(database)) == count
    assert len(database.rows("SELECT * FROM applyto")) == 1


def test_applying_works_when_the_publisher_no_longer_exists(client, database, job):
    database.sqlite.execute("DELETE FROM jobpublisher")
    database.commit()
    apply(client, job)
    assert flashed(client) == [("success", "Application submitted successfully!")]
    assert notifications(database) == []


def test_a_failed_notification_does_not_leave_half_an_application(client, database, job):
    database.sqlite.execute("DROP TABLE notifications")
    database.commit()
    apply(client, job)
    assert flashed(client)[0][0] == "danger"
    assert database.rows("SELECT * FROM applyto") == []


@pytest.mark.parametrize(("role", "page"), [
    ("publisher", "/publisherdashboard"), (None, "/seekerdashboard"), ("admin", "/seekerdashboard")])
def test_only_seekers_can_apply(client, database, job, role, page):
    sign_in(client, role)
    assert client.post("/apply_job", data={"job_id": job}).headers["Location"] == page
    [(category, message)] = flashed(client)
    assert category == "warning"
    assert "Only job seekers can apply to jobs" in message
    assert "التقديم على الوظائف متاح للباحثين عن عمل فقط" in message
    assert database.rows("SELECT * FROM applyto") == []
    assert notifications(database) == []


def test_a_publisher_returns_to_the_page_they_came_from(client, database, job):
    sign_in(client, "publisher")
    response = client.post("/apply_job", data={"job_id": job}, headers={"Referer": "/searchjob"})
    assert response.headers["Location"] == "/searchjob"


def test_a_publisher_sees_the_message_on_the_search_page(client, database, job):
    sign_in(client, "publisher")
    response = client.post(
        "/apply_job", data={"job_id": job}, headers={"Referer": "/searchjob"}, follow_redirects=True)
    assert response.request.path == "/searchjob"
    assert "Only job seekers can apply to jobs" in response.get_data(as_text=True)


def test_applying_needs_sign_in(client, database, job):
    assert client.post("/apply_job", data={"job_id": job}).headers["Location"] == "/login"
    assert notifications(database) == []
