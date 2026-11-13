#!/usr/bin/env bash
# Collects what the daily digest reports and prints ONE JSON document on stdout:
#   { generatedAt, beta: <the beta_digest row>, backup: <run|null>, restoreTest: <run|null> }
# where a run is gh's { conclusion, status, createdAt, url } of the newest run of backup.yml or
# restore-test.yml. `null` means "not run yet": the workflow never ran, or every run so far was
# skipped because the backup bucket is not set up (ticket 24); that is reported, never an error. Any other failure
# (database, gh) fails the script.
#
# Aggregates only (the beta_digest view, migration 0019): no person identifiers, no health data.
# The database is read in a read-only session.
#
# Env:
#   PROD_DATABASE_URL  the production database (the owner connection; the views are operator-only)
#   GH_TOKEN           token gh uses (the workflow's github.token, `actions: read`)
#   GH_REPO            owner/name when not run inside a checkout of the repo
set -euo pipefail

: "${PROD_DATABASE_URL:?PROD_DATABASE_URL is required}"

beta="$(PGOPTIONS='-c default_transaction_read_only=on' \
  psql "$PROD_DATABASE_URL" --no-psqlrc --quiet --tuples-only --no-align \
  --set ON_ERROR_STOP=1 --command 'select row_to_json(d) from beta_digest d')"
if [ -z "$beta" ]; then
  echo "digest-collect: beta_digest returned no row" >&2
  exit 1
fi

# The newest run that was not skipped (a scheduled run skipped for missing bucket settings is not a run).
last_run() { # last_run workflow-file
  gh run list --workflow "$1" --limit 10 --json conclusion,status,createdAt,url \
    | jq 'map(select(.conclusion != "skipped")) | first // null'
}

backup="$(last_run backup.yml)"
restore_test="$(last_run restore-test.yml)"

jq -n \
  --arg generatedAt "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  --argjson beta "$beta" \
  --argjson backup "$backup" \
  --argjson restoreTest "$restore_test" \
  '{generatedAt: $generatedAt, beta: $beta, backup: $backup, restoreTest: $restoreTest}'
