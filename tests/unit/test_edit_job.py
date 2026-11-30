import datetime
from decimal import Decimal

import pytest

from website import views


class FakeJobDatabase:
    def __init__(self, salary):
        self.connection = self
        self.salary = salary

    def cursor(self, *args):
        return self

    def close(self):
        pass

    def rollback(self):
        pass

    def execute(self, query, parameters=()):
        pass

    def fetchone(self):
        return {
            "JobID": 1,
            "PostingDate": datetime.date(2026, 1, 1),
            "Salary": self.salary,
            "City": "Amman",
            "Status": "Open",
            "jobtitle": "Accountant",
            "jobdescription": "Description",
            "PublisherID": 1,
            "disability_type": "Other",
        }


@pytest.mark.parametrize(("salary", "shown"), [(Decimal("500.00"), "500"), (Decimal("500.50"), "500.50")])
def test_edit_form_shows_a_salary_the_server_accepts(client, monkeypatch, salary, shown):
    monkeypatch.setattr(views, "mysql", FakeJobDatabase(salary))
    with client.session_transaction() as session:
        session.update(user_id=1, role="publisher")
    page = client.get("/edit_job/1").get_data(as_text=True)
    assert f'name="salary" value="{shown}"' in page
