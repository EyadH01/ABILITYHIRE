import sys
import types

import pytest

try:
    import flask_mysqldb  # noqa: F401
except ImportError:
    stub = types.ModuleType("flask_mysqldb")
    stub.MySQL = type("MySQL", (), {"init_app": lambda self, app: None})
    sys.modules["flask_mysqldb"] = stub
    sys.modules.setdefault("MySQLdb", types.ModuleType("MySQLdb"))

from website import accessible_places_service, create_app


@pytest.fixture(autouse=True)
def empty_cache():
    accessible_places_service._cache.clear()


@pytest.fixture
def client():
    return create_app().test_client()
