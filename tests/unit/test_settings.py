import pytest

ROLES = [("seeker", "seeker_id"), ("publisher", "publisher_id")]


def sign_in(client, role):
    with client.session_transaction() as session:
        session.update(user_id=5, role=role)


def saved_settings(database, column):
    return database.rows(f"SELECT font_size, notifications FROM user_settings WHERE {column} = 5")


@pytest.mark.parametrize(("role", "column"), ROLES)
@pytest.mark.parametrize("path", ["/setting", "/update_settings"])
def test_settings_are_saved_and_replaced(client, database, path, role, column):
    sign_in(client, role)
    client.post(path, data={"fontSize": "18px", "notifications": "on"})
    assert saved_settings(database, column) == [("18px", 1)]
    client.post(path, data={"fontSize": "20px", "notifications": "off"})
    assert saved_settings(database, column) == [("20px", 0)]


@pytest.mark.parametrize(("role", "column"), ROLES)
def test_update_settings_returns_to_the_settings_page(client, database, role, column):
    sign_in(client, role)
    response = client.post("/update_settings", data={"fontSize": "18px", "notifications": "on"}, follow_redirects=True)
    assert response.request.path == "/setting"
    assert response.status_code == 200
    assert "Settings saved successfully!" in response.get_data(as_text=True)


def test_update_settings_keeps_the_defaults_for_missing_values(client, database):
    sign_in(client, "seeker")
    client.post("/update_settings")
    assert saved_settings(database, "seeker_id") == [("16px", 0)]


def test_update_settings_needs_sign_in(client, database):
    assert client.post("/update_settings", data={"fontSize": "18px"}).headers["Location"] == "/login"
    assert database.rows("SELECT * FROM user_settings") == []


def test_update_settings_reports_a_database_error(client, database):
    sign_in(client, "seeker")
    database.sqlite.execute("DROP TABLE user_settings")
    response = client.post("/update_settings", data={"fontSize": "18px"})
    assert response.headers["Location"] == "/setting"
    with client.session_transaction() as session:
        [(category, message)] = session["_flashes"]
    assert category == "danger"
    assert message.startswith("Error processing settings")
