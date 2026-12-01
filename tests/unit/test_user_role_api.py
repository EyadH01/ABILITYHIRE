from pathlib import Path

import pytest

VOICE_SCRIPT = Path(__file__).parents[2] / "website" / "static" / "js" / "accessibility.js"


@pytest.mark.parametrize("role", ["seeker", "publisher"])
def test_returns_the_role_of_the_signed_in_user(client, role):
    with client.session_transaction() as session:
        session.update(user_id=1, role=role)
    response = client.get("/api/get_user_role")
    assert response.status_code == 200
    assert response.get_json() == {"role": role}


def test_returns_no_role_without_signing_in(client):
    assert client.get("/api/get_user_role").get_json() == {"role": None}


def test_the_voice_dashboard_command_uses_this_api():
    assert "fetch('/api/get_user_role')" in VOICE_SCRIPT.read_text(encoding="utf-8")
