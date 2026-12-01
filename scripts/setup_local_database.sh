#!/usr/bin/env bash
set -euo pipefail

database_name="${1:-}"
if [[ ! "$database_name" =~ ^[A-Za-z0-9_]+$ ]]; then
    echo "Usage: $0 DATABASE_NAME [mysql options, for example: -u root -p]" >&2
    exit 1
fi
shift

dump_directory="$(cd "$(dirname "${BASH_SOURCE[0]}")/../Database" && pwd)"

print_setup_sql() {
    echo "CREATE DATABASE \`$database_name\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    echo "USE \`$database_name\`;"
    echo "SET FOREIGN_KEY_CHECKS=0;"
    for dump_file in "$dump_directory"/*.sql; do
        cat "$dump_file"
        echo
    done
}

print_setup_sql | mysql "$@" --default-character-set=utf8mb4
echo "Database $database_name is ready"
