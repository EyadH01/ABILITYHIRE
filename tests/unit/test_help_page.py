import pytest


def test_help_page_opens_without_signing_in(client):
    response = client.get("/help")
    assert response.status_code == 200
    assert "Help & Support" in response.get_data(as_text=True)


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_help_page_opens_for_signed_in_users(client, database, role):
    with client.session_transaction() as session:
        session.update(user_id=1, role=role)
    assert client.get("/help").status_code == 200
