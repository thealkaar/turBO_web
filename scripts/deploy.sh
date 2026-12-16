#!/bin/bash
# Alkaar Life OS - Production Deployment Script
# Usage: ./scripts/deploy.sh [staging|production]

set -euo pipefail

ENVIRONMENT="${1:-production}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "🚀 Deploying Alkaar Life OS to ${ENVIRONMENT}..."

# Check required files
if [[ ! -f "${PROJECT_DIR}/.env" ]]; then
    echo "❌ Error: .env file not found. Copy .env.production.example to .env and configure."
    exit 1
fi

# Load environment variables
set -a
source "${PROJECT_DIR}/.env"
set +a

# Validate required variables
required_vars=("POSTGRES_PASSWORD" "AUTH_SECRET")
for var in "${required_vars[@]}"; do
    if [[ -z "${!var:-}" ]]; then
        echo "❌ Error: Required environment variable ${var} is not set in .env"
        exit 1
    fi
done

if [[ "${#AUTH_SECRET}" -lt 32 ]]; then
    echo "❌ Error: AUTH_SECRET must be at least 32 characters for production."
    exit 1
fi

echo "✅ Environment validation passed"

# Build and start services
cd "${PROJECT_DIR}"

echo "🔨 Building Docker images..."
docker compose -f docker-compose.prod.yml build --pull

echo "🗄️  Starting PostgreSQL..."
docker compose -f docker-compose.prod.yml up -d postgres

# Wait for PostgreSQL to be healthy
echo "⏳ Waiting for PostgreSQL to be ready..."
for i in {1..30}; do
    if docker compose -f docker-compose.prod.yml exec -T postgres pg_isready -U "${POSTGRES_USER:-alkaar}" >/dev/null 2>&1; then
        echo "✅ PostgreSQL is ready"
        break
    fi
    if [[ $i -eq 30 ]]; then
        echo "❌ PostgreSQL failed to start in time"
        exit 1
    fi
    sleep 2
done

echo "🚀 Starting API server..."
docker compose -f docker-compose.prod.yml up -d api

# Wait for API to be healthy
echo "⏳ Waiting for API to be ready..."
for i in {1..30}; do
    if curl -sf "http://localhost:4000/api/health" >/dev/null 2>&1; then
        echo "✅ API is ready"
        break
    fi
    if [[ $i -eq 30 ]]; then
        echo "❌ API failed to start in time"
        docker compose -f docker-compose.prod.yml logs api
        exit 1
    fi
    sleep 2
done

if ! curl -sf "http://localhost:4000/" >/dev/null 2>&1; then
    echo "❌ Web app failed to load"
    docker compose -f docker-compose.prod.yml logs api
    exit 1
fi

echo ""
echo "🎉 Deployment complete!"
echo "   Web app: http://localhost:4000"
echo "   Health: http://localhost:4000/api/health"
echo ""
echo "📋 Useful commands:"
echo "   View logs:     docker compose -f docker-compose.prod.yml logs -f"
echo "   Stop:          docker compose -f docker-compose.prod.yml down"
echo "   Restart API:   docker compose -f docker-compose.prod.yml restart api"
echo "   Backup DB:     docker compose -f docker-compose.prod.yml exec postgres pg_dump -U ${POSTGRES_USER:-alkaar} ${POSTGRES_DB:-alkaar} > backup.sql"