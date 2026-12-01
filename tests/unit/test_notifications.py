from website import views


class UnavailableDatabase:
    @property
    def connection(self):
        raise RuntimeError("database is unavailable")


def test_notifications_redirect_home_when_the_database_fails(client, monkeypatch):
    monkeypatch.setattr(views, "mysql", UnavailableDatabase())
    with client.session_transaction() as session:
        session.update(user_id=1, role="publisher")
    response = client.get("/notifications")
    assert response.status_code == 302
    assert response.headers["Location"] == "/"
