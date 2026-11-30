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

from website import accessible_places_service, create_app


@pytest.fixture(autouse=True)
def empty_cache():
    accessible_places_service._cache.clear()


@pytest.fixture
def client():
    return create_app().test_client()
