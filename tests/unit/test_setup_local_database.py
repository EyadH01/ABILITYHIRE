import os
import subprocess
from pathlib import Path

import pytest

REPOSITORY = Path(__file__).parents[2]
SETUP_SCRIPT = REPOSITORY / "scripts" / "setup_local_database.sh"


@pytest.fixture
def run_setup(tmp_path):
    received_sql = tmp_path / "received.sql"
    received_options = tmp_path / "options.txt"
    fake_mysql = tmp_path / "mysql"
    fake_mysql.write_text(f'#!/bin/sh\necho "$@" > "{received_options}"\ncat > "{received_sql}"\n')
    fake_mysql.chmod(0o755)

    def run(*arguments):
        result = subprocess.run(
            [SETUP_SCRIPT, *arguments],
            env={**os.environ, "PATH": f"{tmp_path}:{os.environ['PATH']}"},
            cwd=tmp_path,
            capture_output=True,
            text=True,
        )
        sql = received_sql.read_bytes().decode("utf-8") if received_sql.exists() else ""
        options = received_options.read_text() if received_options.exists() else ""
        return result, sql, options

    return run


def test_imports_every_dump_with_foreign_key_checks_off(run_setup):
    result, sql, _ = run_setup("abilityhire")
    assert result.returncode == 0
    foreign_key_checks_off = sql.index("SET FOREIGN_KEY_CHECKS=0;")
    for dump in (REPOSITORY / "Database").rglob("*.sql"):
        assert sql.index(dump.read_bytes().decode("utf-8")) > foreign_key_checks_off


def test_creates_a_new_database_without_replacing_an_existing_one(run_setup):
    _, sql, _ = run_setup("abilityhire_test")
    assert sql.startswith("CREATE DATABASE `abilityhire_test`")
    assert "USE `abilityhire_test`;" in sql


def test_passes_client_options_to_mysql(run_setup):
    _, _, options = run_setup("abilityhire", "-u", "root", "-p")
    assert options.startswith("-u root -p")


@pytest.mark.parametrize("arguments", [(), ("invalid`name",), ("-u",)])
def test_rejects_a_missing_or_invalid_database_name(run_setup, arguments):
    result, sql, _ = run_setup(*arguments)
    assert result.returncode == 1
    assert "Usage" in result.stderr
    assert sql == ""


def test_migrations_run_after_every_dump(run_setup):
    _, sql, _ = run_setup("abilityhire")
    last_dump = max(sql.index(path.read_bytes().decode("utf-8")) for path in (REPOSITORY / "Database").glob("*.sql"))
    for migration in (REPOSITORY / "Database" / "migrations").glob("*.sql"):
        assert sql.index(migration.read_text(encoding="utf-8")) > last_dump
