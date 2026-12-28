#!/usr/bin/env bash
# Run on a disposable Linux runner. Never select a pre-existing database.
set -euo pipefail
cd "$(dirname "$0")/../.."
export TEST_ADMIN_USER=spacium_operator TEST_DB_USER=spacium_runtime MIGRATION_DB_USER=spacium_migrator
for key in TEST_ADMIN_PASSWORD TEST_DB_PASSWORD MIGRATION_DB_PASSWORD; do
  printf -v "$key" '%s' "$(openssl rand -hex 32)"
  export "${key?}"
  echo "::add-mask::${!key}"
done
export POSTGRES_PASSWORD="$TEST_ADMIN_PASSWORD" RUNTIME_DB_PASSWORD="$TEST_DB_PASSWORD"
db=$(docker run -d -e POSTGRES_PASSWORD -e POSTGRES_USER="$TEST_ADMIN_USER" -e POSTGRES_DB=spacium_test \
  --tmpfs /var/lib/postgresql/data -p 127.0.0.1::5432 \
  postgres:17-alpine@sha256:b0f9560a2de083e2cc7382e75f808c7381a32852a7ec49117deedb300e552b24)
trap 'docker stop "$db" >/dev/null && docker rm "$db" >/dev/null' EXIT
port=$(docker port "$db" 5432/tcp)
export TEST_DB_URL="jdbc:postgresql://$port/spacium_test"
export TEST_ADMIN_URL="$TEST_DB_URL"
for attempt in {1..60}; do
  if docker exec "$db" pg_isready -q -h 127.0.0.1 -U "$TEST_ADMIN_USER" -d spacium_test; then break; fi
  sleep 1
done
docker exec -i -e MIGRATION_DB_PASSWORD -e RUNTIME_DB_PASSWORD "$db" \
  psql -X -U "$TEST_ADMIN_USER" -d spacium_test < scripts/db/provision-roles.sql
(cd backend && mvn -B -ntp clean verify)
export PGPASSWORD="$TEST_DB_PASSWORD"
docker exec -i -e PGPASSWORD "$db" psql -X -h 127.0.0.1 -U "$TEST_DB_USER" -d spacium_test < deploy/verify.sql
echo "Runtime privileges and FORCE RLS verified"
