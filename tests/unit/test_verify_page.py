import html
import re

import pytest


@pytest.fixture
def code_pattern(client):
    page = client.get("/verify").get_data(as_text=True)
    return html.unescape(re.search(r'name="otp"[^>]* pattern="([^"]+)"', page).group(1))


@pytest.mark.parametrize("code", ["123456", "100000", "999999"])
def test_six_digit_codes_can_be_submitted(code_pattern, code):
    assert re.fullmatch(code_pattern, code)


@pytest.mark.parametrize("code", ["", "12345", "1234567", "12345a", r"\dddddd"])
def test_other_values_are_rejected_by_the_form(code_pattern, code):
    assert not re.fullmatch(code_pattern, code)
