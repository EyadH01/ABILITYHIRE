import sys
import types

import pytest

try:
    import flask_mysqldb  # noqa: F401
except ImportError:
    stub = types.ModuleType("flask_mysqldb")
    stub.MySQL = type("MySQL", (), {"init_app": lambda self, app: None})
    sys.modules["flask_mysqldb"] = stub
    mysql_driver = types.ModuleType("MySQLdb")
    mysql_driver.IntegrityError = type("IntegrityError", (Exception,), {})
    mysql_driver.cursors = types.SimpleNamespace(DictCursor=None)
    sys.modules.setdefault("MySQLdb", mysql_driver)

from account_database import AccountDatabase
from website import accessible_places_service, auth, create_app, frontend, views


@pytest.fixture(autouse=True)
def empty_cache():
    accessible_places_service._cache.clear()


@pytest.fixture(autouse=True)
def without_a_built_frontend(monkeypatch, tmp_path):
    monkeypatch.setattr(frontend, "DEFAULT_DIRECTORY", tmp_path / "missing")


@pytest.fixture
def client():
    return create_app().test_client()


@pytest.fixture
def database(monkeypatch):
    account_database = AccountDatabase()
    monkeypatch.setattr(auth, "mysql", account_database)
    monkeypatch.setattr(views, "mysql", account_database)
    for name, module in list(sys.modules.items()):
        if name.startswith("website.api_") and hasattr(module, "mysql"):
            monkeypatch.setattr(module, "mysql", account_database)
    return account_database
