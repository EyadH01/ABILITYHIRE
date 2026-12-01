import pytest

from website import api_seeker, seeker_records
from website.applications import APPLICATION_STATUSES, FINAL_STATUSES
from website.jordan_locations import cities_in_the_same_place, load_locations

WEB = {"X-AbilityHire-Client": "web"}
READ_PATHS = ("/api/seeker/dashboard", "/api/seeker/recommended-jobs", "/api/applications")


@pytest.fixture(autouse=True)
def people(database):
    database.add("jobpublisher", fname="Publisher", phoneNumber="1")
    database.add("jobseeker", fname="Sara", phoneNumber="2", city="Amman")
    database.add("jobseeker", fname="Omar", phoneNumber="3", city=None)
    return database


@pytest.fixture
def add_job(database):
    def add(**changes):
        values = {"jobtitle": "Tester", "jobdescription": "Test websites", "City": "Amman", "Salary": 900,
                  "PostingDate": "2026-01-01", "Status": "Open", "disability_type": "Other", "PublisherID": 1, **changes}
        return database.add("job", **values)

    return add


@pytest.fixture
def apply(database):
    def add(job_id, seeker_id=1, status="submitted", date="2026-01-05"):
        database.add("applyto", seekerid=seeker_id, jobid=job_id, applytoDate=date, status=status)

    return add


def sign_in(client, role="seeker", user_id=1):
    with client.session_transaction() as session:
        session.update(user_id=user_id, role=role)


def read(client, path, **parameters):
    response = client.get(path, query_string=parameters)
    assert response.status_code == 200
    return response.get_json()


def error_code(response):
    return response.get_json()["error"]["code"]


@pytest.mark.parametrize("path", READ_PATHS)
def test_only_seekers_can_read(client, path):
    response = client.get(path)
    assert (response.status_code, error_code(response)) == (401, "signed_out")
    sign_in(client, "publisher")
    response = client.get(path)
    assert (response.status_code, error_code(response)) == (403, "seekers_only")


def test_applications_have_every_field(client, add_job, apply):
    job_id = add_job()
    apply(job_id, status="interview")
    sign_in(client)
    assert read(client, "/api/applications") == {
        "applications": [{
            "job_id": job_id, "applied_on": "2026-01-05", "status": "interview",
            "job": {"title": "Tester", "city": "Amman", "salary": 900.0, "currency": "JOD", "status": "Open"},
        }],
        "total": 1, "page": 1, "pages": 1,
    }


def test_applications_of_others_are_never_shown(client, add_job, apply):
    apply(add_job(), seeker_id=2)
    sign_in(client)
    assert read(client, "/api/applications")["applications"] == []


def test_a_removed_job_or_employer_leaves_the_application_without_a_job(client, add_job, apply):
    apply(404)
    apply(add_job(PublisherID=99))
    sign_in(client)
    assert [application["job"] for application in read(client, "/api/applications")["applications"]] == [None, None]


@pytest.mark.parametrize("status", APPLICATION_STATUSES)
def test_applications_are_filtered_by_status(client, add_job, apply, status):
    for known in APPLICATION_STATUSES:
        apply(add_job(), status=known)
    sign_in(client)
    result = read(client, "/api/applications", status=status)
    assert ([application["status"] for application in result["applications"]], result["total"]) == ([status], 1)


def test_applications_in_progress_are_not_final(client, add_job, apply):
    for status in APPLICATION_STATUSES:
        apply(add_job(), status=status)
    sign_in(client)
    found = {application["status"] for application in read(client, "/api/applications", status="in_progress")["applications"]}
    assert found == set(APPLICATION_STATUSES) - set(FINAL_STATUSES)


@pytest.mark.parametrize("status", ["", "unknown", "' OR 1=1 --"])
def test_unknown_statuses_are_ignored(client, add_job, apply, status):
    apply(add_job())
    sign_in(client)
    assert read(client, "/api/applications", status=status)["total"] == 1


def test_applications_are_paged_newest_first(client, add_job, apply):
    for day in range(1, seeker_records.APPLICATIONS_PER_PAGE + 2):
        apply(add_job(), date=f"2026-01-{day:02}")
    sign_in(client)
    first, second = read(client, "/api/applications"), read(client, "/api/applications", page=2)
    assert first["applications"][0]["applied_on"] == f"2026-01-{seeker_records.APPLICATIONS_PER_PAGE + 1}"
    assert (len(first["applications"]), first["pages"]) == (seeker_records.APPLICATIONS_PER_PAGE, 2)
    assert [application["applied_on"] for application in second["applications"]] == ["2026-01-01"]


@pytest.mark.parametrize(("page", "shown"), [("0", 1), ("-3", 1), ("x", 1), ("", 1), ("9" * 30, 2)])
def test_pages_outside_the_list_show_the_nearest(client, add_job, apply, page, shown):
    for _ in range(seeker_records.APPLICATIONS_PER_PAGE + 1):
        apply(add_job())
    sign_in(client)
    assert read(client, "/api/applications", page=page)["page"] == shown


def test_withdrawing(client, database, add_job, apply):
    job_id = add_job()
    apply(job_id)
    sign_in(client)
    response = client.post(f"/api/applications/{job_id}/withdraw", headers=WEB)
    assert (response.status_code, response.get_json()) == (200, {"status": "withdrawn"})
    assert database.rows("SELECT status FROM applyto") == [("withdrawn",)]
    assert database.rows("SELECT receiver_id, receiver_role, type FROM notifications") == [(1, "publisher", "withdrawn")]


@pytest.mark.parametrize("status", FINAL_STATUSES)
def test_final_applications_are_not_withdrawn(client, database, add_job, apply, status):
    job_id = add_job()
    apply(job_id, status=status)
    sign_in(client)
    response = client.post(f"/api/applications/{job_id}/withdraw", headers=WEB)
    assert (response.status_code, error_code(response)) == (409, "application_final")
    assert database.rows("SELECT status FROM applyto") == [(status,)]


def test_only_own_existing_applications_are_withdrawn(client, database, add_job, apply):
    job_id = add_job()
    apply(job_id, seeker_id=2)
    sign_in(client)
    for path in (job_id, 999):
        response = client.post(f"/api/applications/{path}/withdraw", headers=WEB)
        assert (response.status_code, error_code(response)) == (404, "application_not_found")
    assert database.rows("SELECT status FROM applyto") == [("submitted",)]


def test_withdrawing_is_protected(client, database, add_job, apply):
    job_id = add_job()
    apply(job_id)
    path = f"/api/applications/{job_id}/withdraw"
    assert client.post(path, headers=WEB).status_code == 401
    sign_in(client)
    assert client.post(path).status_code == 403
    sign_in(client, "publisher")
    assert error_code(client.post(path, headers=WEB)) == "seekers_only"
    assert database.rows("SELECT status FROM applyto") == [("submitted",)]


def test_the_dashboard_counts_only_own_data(client, database, add_job, apply):
    jobs = [add_job(jobtitle=f"Job {number}") for number in range(5)]
    for day, (job_id, status) in enumerate(zip(jobs, ("submitted", "interview", "hired", "withdrawn")), start=1):
        apply(job_id, status=status, date=f"2026-01-0{day}")
    apply(jobs[4], seeker_id=2)
    for user_id, role in ((1, "seeker"), (1, "publisher"), (2, "seeker")):
        database.add("favorites", user_id=user_id, job_id=jobs[0], role=role)
    database.add("favorites", user_id=1, job_id=404, role="seeker")
    for receiver_id, role, status in ((1, "seeker", "unread"), (1, "seeker", "read"), (1, "publisher", "unread"),
                                      (2, "seeker", "unread")):
        database.add("notifications", receiver_id=receiver_id, receiver_role=role, status=status, job_id=1, message="",
                     type="x", sender_id=1)
    sign_in(client)
    dashboard = read(client, "/api/seeker/dashboard")
    latest = dashboard.pop("latest_applications")
    assert dashboard == {"applications": 4, "in_progress": 2, "saved_jobs": 1, "unread_notifications": 1}
    assert [application["job"]["title"] for application in latest] == ["Job 3", "Job 2", "Job 1"]


def test_a_new_seeker_has_an_empty_dashboard(client):
    sign_in(client)
    assert read(client, "/api/seeker/dashboard") == {
        "applications": 0, "in_progress": 0, "saved_jobs": 0, "unread_notifications": 0, "latest_applications": [],
    }


@pytest.mark.parametrize("city", ["Amman", "amman", "عمّان", "عمان", " Amman "])
def test_recommended_jobs_match_the_city_in_both_languages(client, database, add_job, city):
    database.sqlite.execute("UPDATE jobseeker SET city = ? WHERE seekerID = 1", (city,))
    for name, title in (("Amman", "English"), ("عمان", "Arabic"), ("عمّان", "Marks"), ("Irbid", "Elsewhere")):
        add_job(City=name, jobtitle=title)
    sign_in(client)
    result = read(client, "/api/seeker/recommended-jobs")
    assert [job["title"] for job in result["jobs"]] == ["Marks", "Arabic", "English"]
    assert result["city"] == city.strip()


def test_recommended_jobs_are_open_newest_first_and_at_most_three(client, database, add_job):
    for day in range(1, 5):
        add_job(jobtitle=f"Job {day}", PostingDate=f"2026-01-0{day}")
    closed = add_job(jobtitle="Closed", Status="Closed", PostingDate="2026-02-01")
    database.add("favorites", user_id=1, job_id=closed - 1, role="seeker")
    sign_in(client)
    jobs = read(client, "/api/seeker/recommended-jobs")["jobs"]
    assert [job["title"] for job in jobs] == ["Job 4", "Job 3", "Job 2"]
    assert [job["is_saved"] for job in jobs] == [True, False, False]


@pytest.mark.parametrize("city", [None, "", "  "])
def test_without_a_city_nothing_is_recommended(client, database, add_job, city):
    database.sqlite.execute("UPDATE jobseeker SET city = ? WHERE seekerID = 1", (city,))
    add_job(City="")
    add_job()
    sign_in(client)
    assert read(client, "/api/seeker/recommended-jobs") == {"jobs": [], "city": None}


def test_a_deleted_account_gets_no_recommendations(client, add_job):
    add_job()
    sign_in(client, user_id=99)
    assert read(client, "/api/seeker/recommended-jobs") == {"jobs": [], "city": None}


def test_cities_outside_the_list_are_compared_by_name(database):
    locations = load_locations(database.cursor())
    cities = ["paris", "Al-Paris", "Amman", "London", None]
    assert cities_in_the_same_place(locations, "Paris", cities) == ["paris", "Al-Paris"]


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_saved_jobs_are_listed_per_role(client, database, add_job, apply, role):
    mine, others = add_job(jobtitle="Mine"), add_job(jobtitle="Others")
    apply(mine)
    database.add("favorites", user_id=1, job_id=mine, role=role)
    database.add("favorites", user_id=2, job_id=others, role=role)
    database.add("favorites", user_id=1, job_id=others, role="publisher" if role == "seeker" else "seeker")
    sign_in(client, role)
    result = read(client, "/api/saved-jobs")
    assert [(job["title"], job["is_saved"], job["has_applied"]) for job in result["jobs"]] == [
        ("Mine", True, role == "seeker")
    ]
    assert (result["total"], result["page"], result["pages"]) == (1, 1, 1)


def test_saved_jobs_are_newest_first_and_keep_closed_jobs(client, database, add_job):
    for title, status, saved_at in (("Old", "Open", "2026-01-01"), ("New", "Closed", "2026-02-01"),
                                    ("Newer", "Open", "2026-02-01")):
        database.add("favorites", user_id=1, job_id=add_job(jobtitle=title, Status=status), role="seeker", created_at=saved_at)
    database.add("favorites", user_id=1, job_id=404, role="seeker")
    sign_in(client)
    result = read(client, "/api/saved-jobs")
    assert [job["title"] for job in result["jobs"]] == ["Newer", "New", "Old"]
    assert result["total"] == 3


def test_saved_jobs_are_paged(client, database, add_job):
    for _ in range(seeker_records.PAGE_SIZE + 1):
        database.add("favorites", user_id=1, job_id=add_job(), role="seeker")
    sign_in(client)
    first, last = read(client, "/api/saved-jobs"), read(client, "/api/saved-jobs", page=99)
    assert (len(first["jobs"]), first["pages"]) == (seeker_records.PAGE_SIZE, 2)
    assert (len(last["jobs"]), last["page"]) == (1, 2)


def test_saved_jobs_need_an_account(client):
    response = client.get("/api/saved-jobs")
    assert (response.status_code, error_code(response)) == (401, "signed_out")


def test_the_dashboard_shows_three_of_each():
    assert (api_seeker.LATEST_APPLICATIONS, api_seeker.RECOMMENDED_JOBS) == (3, 3)
