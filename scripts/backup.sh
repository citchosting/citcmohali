#!/bin/sh
# scripts/backup.sh
# Production automated backup script for PostgreSQL and uploads.
# Keeps 14 daily backups and 8 weekly backups.

set -e

BACKUP_DIR="${BACKUP_DIR:-/backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
DATE_DAY=$(date +"%u") # 1 = Monday, 7 = Sunday

mkdir -p "${BACKUP_DIR}/daily" "${BACKUP_DIR}/weekly"

echo "[$(date)] Starting CITC backup..."

# 1. Database backup using custom format (-Fc)
DB_BACKUP_FILE="${BACKUP_DIR}/daily/citc_db_${TIMESTAMP}.dump"
echo "[$(date)] Dumping PostgreSQL database to ${DB_BACKUP_FILE}..."
pg_dump -h "${PGHOST:-postgres}" -U "${PGUSER:-citc}" -d "${PGDATABASE:-citc}" -Fc > "${DB_BACKUP_FILE}"

# 2. Uploads archive
UPLOADS_SRC="${UPLOADS_DIR:-/srv/uploads}"
UPLOADS_BACKUP_FILE="${BACKUP_DIR}/daily/citc_uploads_${TIMESTAMP}.tar.gz"
if [ -d "${UPLOADS_SRC}" ]; then
  echo "[$(date)] Archiving uploads to ${UPLOADS_BACKUP_FILE}..."
  tar -czf "${UPLOADS_BACKUP_FILE}" -C "${UPLOADS_SRC}" .
fi

# 3. Weekly backup rotation (on Sundays)
if [ "${DATE_DAY}" -eq 7 ]; then
  echo "[$(date)] Archiving weekly snapshot..."
  cp "${DB_BACKUP_FILE}" "${BACKUP_DIR}/weekly/"
  if [ -f "${UPLOADS_BACKUP_FILE}" ]; then
    cp "${UPLOADS_BACKUP_FILE}" "${BACKUP_DIR}/weekly/"
  fi
fi

# 4. Retention cleanup: keep 14 daily and 8 weekly backups
echo "[$(date)] Cleaning up older backups..."
find "${BACKUP_DIR}/daily" -name "citc_db_*.dump" -mtime +14 -delete || true
find "${BACKUP_DIR}/daily" -name "citc_uploads_*.tar.gz" -mtime +14 -delete || true
find "${BACKUP_DIR}/weekly" -name "citc_db_*.dump" -mtime +56 -delete || true
find "${BACKUP_DIR}/weekly" -name "citc_uploads_*.tar.gz" -mtime +56 -delete || true

# 5. Optional off-site rsync
if [ -n "${BACKUP_RSYNC_TARGET}" ]; then
  echo "[$(date)] Pushing backups to remote storage: ${BACKUP_RSYNC_TARGET}..."
  rsync -avz "${BACKUP_DIR}/" "${BACKUP_RSYNC_TARGET}/"
fi

echo "[$(date)] Backup completed successfully."

