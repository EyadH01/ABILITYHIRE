import pytest

from website import views


class UnavailableDatabase:
    @property
    def connection(self):
        raise RuntimeError("database is unavailable")


def sign_in(client, user_id, role):
    with client.session_transaction() as session:
        session.clear()
        session.update(user_id=user_id, role=role)


@pytest.fixture
def publisher_notification(database):
    seeker_id = database.add("jobseeker", fname="TEST_Sender", phoneNumber="1")
    publisher_id = database.add("jobpublisher", fname="TEST_Receiver", phoneNumber="2")
    database.add("notifications", sender_id=seeker_id, receiver_id=publisher_id, job_id=1, message="TEST_Message",
                 status="unread", type="apply", timestamp="2026-01-01 10:00:00")
    assert seeker_id == publisher_id
    return publisher_id


def test_notifications_redirect_home_when_the_database_fails(client, monkeypatch):
    monkeypatch.setattr(views, "mysql", UnavailableDatabase())
    sign_in(client, 1, "publisher")
    response = client.get("/notifications")
    assert response.status_code == 302
    assert response.headers["Location"] == "/"


def test_the_receiver_sees_the_notification(client, publisher_notification):
    sign_in(client, publisher_notification, "publisher")
    assert "TEST_Message" in client.get("/notifications").get_data(as_text=True)
    assert client.get("/notifications/count").get_json() == {"unread_count": 1}


def test_a_seeker_with_the_same_id_does_not_see_it(client, publisher_notification):
    sign_in(client, publisher_notification, "seeker")
    assert "TEST_Message" not in client.get("/notifications").get_data(as_text=True)
    assert client.get("/notifications/count").get_json() == {"unread_count": 0}


@pytest.mark.parametrize(("role", "status"), [("seeker", "unread"), ("publisher", "read")])
def test_only_the_receiver_can_mark_it_as_read(client, database, publisher_notification, role, status):
    sign_in(client, publisher_notification, role)
    assert client.post("/notifications/mark_all_read").get_json() == {"success": True}
    assert database.rows("SELECT status FROM notifications") == [(status,)]


def test_a_session_without_a_role_sees_no_notifications(client, publisher_notification):
    with client.session_transaction() as session:
        session.update(user_id=publisher_notification)
    assert "TEST_Message" not in client.get("/notifications").get_data(as_text=True)
    assert client.get("/notifications/count").get_json() == {"unread_count": 0}


@pytest.mark.parametrize(("role", "count"), [("seeker", 0), ("publisher", 1)])
def test_page_header_count_uses_the_role(client, publisher_notification, role, count):
    with client.application.test_request_context():
        from flask import session

        session.update(user_id=publisher_notification, role=role)
        assert views.inject_unread_notifications() == {"unread_notifications": count}


def test_existing_notifications_belong_to_publishers(database, publisher_notification):
    assert database.rows("SELECT receiver_role FROM notifications") == [("publisher",)]
