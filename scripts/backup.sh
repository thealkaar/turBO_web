#!/bin/bash
# Alkaar Life OS - Database Backup Script
# Usage: ./scripts/backup.sh [output-file]

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUTPUT_FILE="${1:-${PROJECT_DIR}/backups/alkaar-backup-$(date +%Y%m%d-%H%M%S).sql}"

# Load environment
if [[ -f "${PROJECT_DIR}/.env" ]]; then
    set -a
    source "${PROJECT_DIR}/.env"
    set +a
fi

POSTGRES_USER="${POSTGRES_USER:-alkaar}"
POSTGRES_DB="${POSTGRES_DB:-alkaar}"

echo "📦 Creating database backup..."

# Create backup directory
mkdir -p "$(dirname "${OUTPUT_FILE}")"

# Create backup
docker compose -f "${PROJECT_DIR}/docker-compose.prod.yml" exec -T postgres \
    pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" > "${OUTPUT_FILE}"

# Compress
gzip "${OUTPUT_FILE}"

echo "✅ Backup saved to ${OUTPUT_FILE}.gz"

# Optional: Upload to cloud storage
# aws s3 cp "${OUTPUT_FILE}.gz" s3://your-bucket/alkaar-backups/
# gsutil cp "${OUTPUT_FILE}.gz" gs://your-bucket/alkaar-backups/