#!/usr/bin/env bash
# Daily Postgres backup for Verity (SPEC Phase 6).
# Usage: ./scripts/backup-db.sh [output-dir]
# Schedule daily on Windows via Task Scheduler:
#   schtasks /create /tn "Verity DB backup" /tr "C:\Work\Repos\verity\scripts\backup-db.sh" /sc daily /st 03:00

set -euo pipefail

OUT_DIR="${1:-./backups}"
STAMP=$(date +%Y%m%d-%H%M%S)
CONTAINER="${VERITY_DB_CONTAINER:-verity-pg-dev}"   # dev container; compose service is verity-db-1
DB_USER="${POSTGRES_USER:-verity}"
DB_NAME="${POSTGRES_DB:-verity}"

mkdir -p "$OUT_DIR"
FILE="$OUT_DIR/verity-$STAMP.sql.gz"

echo "Backing up $DB_NAME from $CONTAINER to $FILE …"
docker exec "$CONTAINER" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$FILE"

# Keep the last 14 backups
ls -1t "$OUT_DIR"/verity-*.sql.gz 2>/dev/null | tail -n +15 | xargs -r rm --
echo "Done. Backups kept (latest first):"
ls -1t "$OUT_DIR"/verity-*.sql.gz | head -5
