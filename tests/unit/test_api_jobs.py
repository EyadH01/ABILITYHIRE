import pytest

from website import api_auth, api_jobs, job_records

WEB = {"X-AbilityHire-Client": "web"}


@pytest.fixture(autouse=True)
def api_database(database, monkeypatch):
    monkeypatch.setattr(api_auth, "mysql", database)
    monkeypatch.setattr(api_jobs, "mysql", database)
    database.add("jobpublisher", fname="TEST_Publisher", phoneNumber="1")
    return database


@pytest.fixture
def add_job(database):
    def add(**changes):
        values = {"jobtitle": "Tester", "jobdescription": "Test websites", "City": "Amman", "Salary": 900,
                  "PostingDate": "2026-01-01", "Status": "Open", "disability_type": "Other", "PublisherID": 1, **changes}
        return database.add("job", **values)

    return add


def sign_in(client, role="seeker", user_id=1):
    with client.session_transaction() as session:
        session.update(user_id=user_id, role=role)


def search(client, **parameters):
    response = client.get("/api/jobs", query_string=parameters)
    assert response.status_code == 200
    return response.get_json()


def titles(result):
    return [job["title"] for job in result["jobs"]]


@pytest.mark.parametrize("path", ["/api/jobs", "/api/jobs/filters"])
def test_search_needs_sign_in(client, path):
    response = client.get(path)
    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "signed_out"


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_every_signed_in_role_can_search(client, add_job, role):
    sign_in(client, role)
    add_job()
    assert search(client)["total"] == 1


def test_a_job_has_every_field(client, add_job):
    sign_in(client)
    job_id = add_job(job_type="remote", accommodation_tags=",flexible_hours,quiet_workspace,")
    assert search(client)["jobs"] == [{
        "id": job_id, "title": "Tester", "description": "Test websites", "city": "Amman", "salary": 900.0, "currency": "JOD",
        "posted_on": "2026-01-01", "status": "Open", "disability_type": "Other", "job_type": "remote",
        "accommodations": ["flexible_hours", "quiet_workspace"], "is_saved": False, "has_applied": False,
    }]


def test_old_jobs_have_no_type_and_no_accommodations(client, add_job):
    sign_in(client)
    add_job()
    [job] = search(client)["jobs"]
    assert (job["job_type"], job["accommodations"]) == (None, [])


@pytest.mark.parametrize("status", ["Closed", "In Progress"])
def test_only_open_jobs_are_found(client, add_job, status):
    sign_in(client)
    add_job(Status=status)
    assert search(client)["total"] == 0


@pytest.mark.parametrize(("parameters", "expected"), [
    ({"keywords": "tester"}, ["A tester"]),
    ({"keywords": "spreadsheets"}, ["B clerk"]),
    ({"keywords": "  clerk  "}, ["B clerk"]),
    ({"city": "irb"}, ["B clerk"]),
    ({"min_salary": "800"}, ["A tester"]),
    ({"min_salary": "900"}, ["A tester"]),
    ({"disability_type": "Deafness"}, ["B clerk"]),
    ({"job_type": "remote"}, ["A tester"]),
    ({"job_type": ["remote", "contract"]}, ["B clerk", "A tester"]),
    ({"accommodation": "flexible_hours"}, ["B clerk", "A tester"]),
    ({"accommodation": ["flexible_hours", "quiet_workspace"]}, ["B clerk"]),
    ({"keywords": "tester", "city": "Irbid"}, []),
    ({"job_type": "unknown", "accommodation": "unknown"}, ["B clerk", "A tester"]),
    ({"keywords": "' OR 1=1 --"}, []),
])
def test_filters(client, add_job, parameters, expected):
    sign_in(client)
    add_job(jobtitle="A tester", job_type="remote", accommodation_tags=",flexible_hours,")
    add_job(jobtitle="B clerk", jobdescription="Fill spreadsheets", City="Irbid", Salary=500, job_type="contract",
            disability_type="Deafness", accommodation_tags=",flexible_hours,quiet_workspace,", PostingDate="2026-02-01")
    assert titles(search(client, **parameters)) == expected


def test_a_tag_does_not_match_part_of_another(client, add_job):
    sign_in(client)
    add_job(accommodation_tags=",accessible_restroom,")
    assert search(client, accommodation="accessible_transport")["total"] == 0


def test_an_invalid_salary_is_ignored_and_reported(client, add_job):
    sign_in(client)
    add_job()
    result = search(client, min_salary="a lot")
    assert (result["total"], result["ignored"]) == (1, ["min_salary"])


def test_results_are_paged_newest_first(client, add_job):
    sign_in(client)
    for number in range(job_records.PAGE_SIZE + 2):
        add_job(jobtitle=f"Job {number}", PostingDate=f"2026-01-{number + 1:02}")
    first, second = search(client), search(client, page=2)
    assert titles(first)[0] == f"Job {job_records.PAGE_SIZE + 1}"
    assert (len(first["jobs"]), first["has_more"], first["total"]) == (12, True, 14)
    assert (titles(second), second["has_more"]) == (["Job 1", "Job 0"], False)


@pytest.mark.parametrize("page", ["0", "-3", "x", ""])
def test_invalid_pages_show_the_first(client, add_job, page):
    sign_in(client)
    add_job()
    assert search(client, page=page)["page"] == 1


def test_saved_and_applied_jobs_are_marked_for_this_user_only(client, database, add_job):
    job_id = add_job()
    database.add("favorites", user_id=1, job_id=job_id, role="seeker")
    database.add("applyto", seekerid=1, jobid=job_id, applytoDate="2026-01-01")
    for role, user_id, expected in (("seeker", 1, True), ("seeker", 2, False), ("publisher", 1, False)):
        sign_in(client, role, user_id)
        [job] = search(client)["jobs"]
        assert (job["is_saved"], job["has_applied"]) == (expected, expected)


def test_featured_jobs_are_public_open_and_recent(client, add_job):
    for day in range(1, 6):
        add_job(jobtitle=f"Job {day}", PostingDate=f"2026-01-0{day}")
    add_job(jobtitle="Closed", Status="Closed", PostingDate="2026-02-01")
    add_job(jobtitle="No publisher", PublisherID=99, PostingDate="2026-02-01")
    assert titles(client.get("/api/jobs/featured").get_json()) == ["Job 5", "Job 4", "Job 3"]


def test_filters_list_the_cities_of_open_jobs(client, add_job):
    sign_in(client)
    for city, status in (("Irbid", "Open"), ("Amman", "Open"), ("Amman", "Open"), ("Zarqa", "Closed"), ("", "Open")):
        add_job(City=city, Status=status)
    result = client.get("/api/jobs/filters").get_json()
    assert result["cities"] == ["Amman", "Irbid"]
    assert len(result["disability_types"]) == 35


def test_map_cities_are_public_and_counted(client, database):
    for city in ("Amman", "Amman", "Jerash", None):
        database.add("accessible_locations", name="x", city=city, latitude=1, longitude=1)
    cities = {city["name"]: city for city in client.get("/api/map/cities").get_json()["cities"]}
    assert list(cities) == ["Amman", "Irbid", "Zarqa", "Madaba", "Ma'an", "Jerash"]
    assert (cities["Amman"]["places"], cities["Irbid"]["places"], cities["Jerash"]["places"]) == (2, 0, 1)
    assert cities["Amman"]["latitude"] == 31.9539


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_saving_and_removing_a_favorite(client, database, add_job, role):
    sign_in(client, role)
    job_id = add_job()
    for _ in range(2):
        assert client.put(f"/api/favorites/{job_id}", headers=WEB).get_json() == {"is_saved": True}
    assert database.rows("SELECT user_id, job_id, role FROM favorites") == [(1, job_id, role)]
    for _ in range(2):
        assert client.delete(f"/api/favorites/{job_id}", headers=WEB).get_json() == {"is_saved": False}
    assert database.rows("SELECT * FROM favorites") == []


def test_a_favorite_of_someone_else_is_kept(client, database, add_job):
    job_id = add_job()
    database.add("favorites", user_id=2, job_id=job_id, role="seeker")
    sign_in(client)
    client.delete(f"/api/favorites/{job_id}", headers=WEB)
    assert len(database.rows("SELECT * FROM favorites")) == 1


@pytest.mark.parametrize("method", ["put", "delete"])
def test_favorites_are_protected(client, add_job, method):
    job_id = add_job()
    assert getattr(client, method)(f"/api/favorites/{job_id}", headers=WEB).status_code == 401
    sign_in(client)
    assert getattr(client, method)(f"/api/favorites/{job_id}").status_code == 403
    assert getattr(client, method)("/api/favorites/999", headers=WEB).status_code == 404


def test_tags_are_stored_with_their_separators():
    assert job_records.encode_tags(["flexible_hours", "quiet_workspace"]) == ",flexible_hours,quiet_workspace,"
    assert job_records.encode_tags([]) is None
    assert job_records.decode_tags(None) == []
    longest = job_records.encode_tags(job_records.ACCOMMODATION_TAGS)
    assert len(longest) <= 255
