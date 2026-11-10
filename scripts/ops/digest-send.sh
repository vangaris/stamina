#!/usr/bin/env bash
# Sends the rendered digest ({ "subject", "text" } JSON on stdin, from digest-render.mjs) as one
# plain-text email through Brevo's transactional API (POST /v3/smtp/email, header `api-key`), the
# same account and sender as the reminder emails (apps/api/src/reminders/create-brevo-email-sender.ts).
# Any answer other than 2xx fails the script. The key reaches curl on stdin, never in the process
# list or the output.
#
# Env:
#   BREVO_API_KEY   Brevo API key (secret)
#   SENDER_EMAIL    the From address (a verified Brevo sender; see scripts/ops/brevo-setup.sh)
#   DIGEST_EMAIL    the recipient
# Optional:
#   SENDER_NAME     display name (default "Stamina")
#   BREVO_API_BASE  API root (default https://api.brevo.com/v3; tests point it at a mock)
set -euo pipefail

: "${BREVO_API_KEY:?BREVO_API_KEY is required}"
: "${SENDER_EMAIL:?SENDER_EMAIL is required}"
: "${DIGEST_EMAIL:?DIGEST_EMAIL is required}"

base="${BREVO_API_BASE:-https://api.brevo.com/v3}"
body="$(jq -c --arg from "$SENDER_EMAIL" --arg name "${SENDER_NAME:-Stamina}" --arg to "$DIGEST_EMAIL" \
  'select((.subject | type) == "string" and (.text | type) == "string")
   | {sender: {email: $from, name: $name}, to: [{email: $to}], subject: .subject, textContent: .text}')"
if [ -z "$body" ]; then
  echo "digest-send: expected {\"subject\", \"text\"} JSON on stdin" >&2
  exit 2
fi

out="$(mktemp)"
trap 'rm -f "$out"' EXIT
status="$(printf 'header = "api-key: %s"\n' "$BREVO_API_KEY" \
  | curl -sS -o "$out" -w '%{http_code}' -X POST -K - \
    -H 'accept: application/json' -H 'content-type: application/json' \
    --data "$body" "$base/smtp/email")"

if [[ ! "$status" =~ ^2 ]]; then
  echo "digest-send: Brevo answered HTTP $status" >&2
  head -c 600 "$out" >&2
  echo >&2
  exit 1
fi
echo "digest sent"
