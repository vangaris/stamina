#!/usr/bin/env bash
# Uploads one backup file to the backup bucket, verifies the stored size, then expires old backups
# (rule: backup-retention.sh). Prints key=, bytes= and pruned= lines (no secrets, no data).
#
# Usage: backup-upload.sh <file>
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
file="${1:?usage: backup-upload.sh <file>}"
# shellcheck source=scripts/ops/backup-s3-env.sh
. "$here/backup-s3-env.sh"

key="$(basename "$file")"
local_bytes="$(wc -c < "$file" | tr -d ' ')"

aws_s3 s3 cp "$file" "s3://$BACKUP_S3_BUCKET/$key" --only-show-errors
remote_bytes="$(aws_s3 s3api head-object --bucket "$BACKUP_S3_BUCKET" --key "$key" \
  --query ContentLength --output text)"
if [ "$remote_bytes" != "$local_bytes" ]; then
  echo "backup-upload: stored size $remote_bytes differs from local size $local_bytes" >&2
  exit 1
fi
echo "key=$key"
echo "bytes=$local_bytes"

# On B2 a delete only hides the file; the bucket's lifecycle rule then removes it for good (docs/backups.md).
expired="$(aws_s3 s3api list-objects-v2 --bucket "$BACKUP_S3_BUCKET" --output json \
  | "$here/backup-retention.sh")"
pruned=0
while IFS= read -r old; do
  [ -n "$old" ] || continue
  aws_s3 s3api delete-object --bucket "$BACKUP_S3_BUCKET" --key "$old" > /dev/null
  pruned=$((pruned + 1))
done <<< "$expired"
echo "pruned=$pruned"
