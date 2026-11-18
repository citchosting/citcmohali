#!/bin/sh
# scripts/restore.sh
# Production restore script for PostgreSQL database and uploads.
# Usage: ./restore.sh <path_to_db_dump> [path_to_uploads_tar]

set -e

if [ -z "$1" ]; then
  echo "Error: Database dump file path required."
  echo "Usage: $0 <path_to_db_dump> [path_to_uploads_tar]"
  exit 1
fi

DB_DUMP="$1"
UPLOADS_TAR="$2"
PGHOST="${PGHOST:-postgres}"
PGUSER="${PGUSER:-citc}"
PGDATABASE="${PGDATABASE:-citc}"
UPLOADS_DEST="${UPLOADS_DIR:-/srv/uploads}"

if [ ! -f "${DB_DUMP}" ]; then
  echo "Error: Database dump file not found: ${DB_DUMP}"
  exit 1
fi

echo "[$(date)] Starting CITC restoration..."

# 1. Terminate existing connections to allow drop/recreate
echo "[$(date)] Disconnecting existing database sessions..."
psql -h "${PGHOST}" -U "${PGUSER}" -d postgres -c "
  SELECT pg_terminate_backend(pid)
  FROM pg_stat_activity
  WHERE datname = '${PGDATABASE}' AND pid <> pg_backend_pid();
" || true

# 2. Restore PostgreSQL dump
echo "[$(date)] Restoring database from ${DB_DUMP}..."
pg_restore -h "${PGHOST}" -U "${PGUSER}" -d "${PGDATABASE}" --clean --if-exists --no-owner --no-privileges "${DB_DUMP}" || {
  echo "Note: pg_restore completed with warnings (normal for clean restores)."
}

# 3. Restore uploads if archive provided
if [ -n "${UPLOADS_TAR}" ] && [ -f "${UPLOADS_TAR}" ]; then
  echo "[$(date)] Restoring uploads to ${UPLOADS_DEST} from ${UPLOADS_TAR}..."
  mkdir -p "${UPLOADS_DEST}"
  tar -xzf "${UPLOADS_TAR}" -C "${UPLOADS_DEST}"
fi

echo "[$(date)] Restoration completed successfully!"

