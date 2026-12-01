import pytest

from scripts.report_job_cities import job_cities
from website import api_auth, api_jobs
from website.jordan_locations import find_location, load_locations, name_variants, unmatched_cities

GOVERNORATES = {"Amman": 7, "Irbid": 8, "Zarqa": 5, "Balqa": 6, "Madaba": 2, "Mafraq": 4, "Jerash": 2, "Ajloun": 3,
                "Karak": 5, "Tafilah": 3, "Ma'an": 4, "Aqaba": 2}


@pytest.fixture(autouse=True)
def api_database(database, monkeypatch):
    monkeypatch.setattr(api_auth, "mysql", database)
    monkeypatch.setattr(api_jobs, "mysql", database)
    return database


@pytest.fixture
def locations(database):
    return load_locations(database.cursor())


@pytest.fixture
def search(client, database):
    database.add("jobpublisher", fname="A", phoneNumber="1")
    for city in ("Amman", "عمان", "Ramtha", "الرمثا", "Irbid, downtown", "Salt", "Maan", "Dubai"):
        database.add("job", jobtitle=city, jobdescription="", City=city, Salary=1, PostingDate="2026-01-01",
                     Status="Open", PublisherID=1)
    with client.session_transaction() as session:
        session.update(user_id=1, role="seeker")

    def run(**parameters):
        return {job["title"] for job in client.get("/api/jobs", query_string=parameters).get_json()["jobs"]}

    return run


def test_every_governorate_has_its_cities_and_one_capital(locations):
    for governorate, count in GOVERNORATES.items():
        cities = [location for location in locations if location["governorate_en"] == governorate]
        assert len(cities) == count
        assert sum(location["is_governorate_capital"] for location in cities) == 1
    assert len(locations) == sum(GOVERNORATES.values())


def test_every_city_is_inside_jordan_and_named_once(locations):
    for location in locations:
        assert 29.1 < location["latitude"] < 33.5 and 34.8 < location["longitude"] < 39.4, location["city_en"]
        assert all("؀" <= letter <= "ۿ" or letter in " ()" for letter in location["city_ar"])
    assert len({location["city_en"] for location in locations}) == len(locations)
    assert len({(location["latitude"], location["longitude"]) for location in locations}) == len(locations)


@pytest.mark.parametrize(("name", "city"), [
    ("Ramtha", "Ramtha"), ("الرمثا", "Ramtha"), ("رمثا", "Ramtha"), ("ramtha", "Ramtha"), ("عمان", "Amman"),
    ("عمّان", "Amman"), ("Salt", "Al-Salt"), ("al-salt", "Al-Salt"), ("Maan", "Ma'an"), ("Petra", "Wadi Musa (Petra)"),
    ("البترا", "Wadi Musa (Petra)"), ("دير أبي سعيد", "Al-Koura (Deir Abu Said)"), ("اربد", "Irbid"),
])
def test_cities_are_found_in_both_languages(locations, name, city):
    assert find_location(locations, name)["city_en"] == city


@pytest.mark.parametrize("name", ["Dubai", "", "City"])
def test_unknown_cities_are_not_found(locations, name):
    assert find_location(locations, name) is None


def test_name_variants_never_include_brackets():
    assert name_variants("Wadi Musa (Petra)") == ["Wadi Musa", "Petra"]
    assert name_variants("Al-Mazra'a") == ["Al-Mazra'a", "Al-Mazraa", "Mazra'a"]


@pytest.mark.parametrize(("parameters", "expected"), [
    ({"city": "Amman"}, {"Amman", "عمان"}),
    ({"city": "عمّان"}, {"Amman", "عمان"}),
    ({"city": "الرمثا"}, {"Ramtha", "الرمثا"}),
    ({"city": "Al-Salt"}, {"Salt"}),
    ({"city": "Ma'an"}, {"Maan"}),
    ({"city": "Dub"}, {"Dubai"}),
    ({"governorate": "Irbid"}, {"Ramtha", "الرمثا", "Irbid, downtown"}),
    ({"governorate": "إربد"}, {"Ramtha", "الرمثا", "Irbid, downtown"}),
    ({"governorate": "Nowhere"}, set()),
])
def test_search_by_city_and_governorate(search, parameters, expected):
    assert search(**parameters) == expected


@pytest.mark.parametrize(("language", "governorate", "city"), [("en", "Irbid", "Ramtha"), ("ar", "إربد", "الرمثا"), ("x", "Irbid", "Ramtha")])
def test_locations_are_public_and_translated(client, language, governorate, city):
    governorates = client.get("/api/locations", query_string={"lang": language}).get_json()["governorates"]
    irbid = governorates[1]
    assert (len(governorates), irbid["value"], irbid["name"]) == (12, "Irbid", governorate)
    assert irbid["cities"][0]["is_capital"]
    ramtha = irbid["cities"][1]
    assert (ramtha["value"], ramtha["name"], ramtha["name_ar"]) == ("Ramtha", city, "الرمثا")
    assert ramtha["latitude"] == 32.5592


def test_unmatched_job_cities_are_reported(database, locations, search):
    cities = job_cities(database.cursor())
    assert unmatched_cities(locations, cities) == ["Dubai", "Irbid, downtown"]
