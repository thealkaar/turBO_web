#!/bin/bash
# Alkaar Life OS - Database Restore Script
# Usage: ./scripts/restore.sh <backup-file.sql.gz>

set -euo pipefail

BACKUP_FILE="${1:-}"

if [[ -z "${BACKUP_FILE}" ]]; then
    echo "Usage: $0 <backup-file.sql.gz>"
    exit 1
fi

if [[ ! -f "${BACKUP_FILE}" ]]; then
    echo "❌ Backup file not found: ${BACKUP_FILE}"
    exit 1
fi

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Load environment
if [[ -f "${PROJECT_DIR}/.env" ]]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

POSTGRES_USER="${POSTGRES_USER:-alkaar}"
POSTGRES_DB="${POSTGRES_DB:-alkaar}"

echo "⚠️  This will REPLACE the current database with the backup."
echo "   Database: ${POSTGRES_DB}"
echo "   Backup:   ${BACKUP_FILE}"
read -p "Are you sure? (yes/no): " confirm

if [[ "${confirm}" != "yes" ]]; then
    echo "Aborted."
    exit 1
fi

echo "🔄 Restoring database..."

# Decompress and restore
gunzip -c "${BACKUP_FILE}" | docker compose -f "${PROJECT_DIR}/docker-compose.prod.yml" exec -T postgres \
    psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"

echo "✅ Database restored successfully"