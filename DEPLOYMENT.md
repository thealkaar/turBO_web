# Alkaar Life OS - Deployment Guide

This guide covers deploying Alkaar Life OS to production with Docker, PostgreSQL, and optional HTTPS via Caddy.

## Free Hobby Deployment (Render + Neon)

This option avoids a VPS and a paid domain. Render hosts the web app and API; Neon provides PostgreSQL. Free-tier limits can change, so check the providers' current [Render free plan details](https://render.com/docs/free) and [Neon plan limits](https://neon.com/pricing) before deploying.

1. Push the deployment code to GitHub. Stage files selectively: do not commit `.env` or `server/data/alkaar-db.json`, which can contain secrets or local app data. The environment files are ignored; the JSON database is tracked, so Git ignore rules alone will not hide its local edits.
2. Create a Neon project and copy its PostgreSQL connection string. Keep the connection string private.
3. In Render, create a **Web Service** from the repository. Use the repository root as the root directory and set:

   **Build command**
   ```bash
   npm ci --prefix server && npm ci --prefix client && npm run build --prefix client
   ```

   **Start command**
   ```bash
   npm start --prefix server
   ```

   Select the free instance plan and Node.js 20.
4. Add these environment variables in Render:
   - `DATABASE_URL`: the Neon connection string
   - `AUTH_SECRET`: a unique secret generated locally, for example with `openssl rand -base64 48`
   - `NODE_ENV`: `production`
5. Deploy. The server serves the built web app and API from the same Render URL; no API proxy or separate frontend host is needed.
6. Open `https://<your-service>.onrender.com/api/health`. Confirm the response reports `"mode":"postgresql"`, then open the service URL and test setup and saving an entry.
7. Keep a separate database backup. Render's free web service has an ephemeral filesystem and sleeps when idle, so local files must not be used for persistent app data. Free instances can also have cold starts and usage limits.

## Prerequisites

- Docker 24+ and Docker Compose 2+
- A server with at least 2GB RAM (4GB recommended)
- Domain name (for HTTPS) or use HTTP for local/testing

## Quick Start (Local Production Test)

```bash
# 1. Copy and configure environment
cp .env.production.example .env
# Edit .env with your values

# 2. Generate secure secrets
openssl rand -base64 48  # For AUTH_SECRET
openssl rand -hex 32     # For POSTGRES_PASSWORD

# 3. Deploy
./scripts/deploy.sh production
```

## Production Deployment Steps

### 1. Server Setup

```bash
# On your server (Ubuntu/Debian)
sudo apt update && sudo apt install -y docker.io docker-compose-plugin
sudo usermod -aG docker $USER
newgrp docker
```

### 2. Configure Environment

```bash
cd /path/to/alkaar
cp .env.production.example .env
```

Edit `.env` with secure values:

```env
POSTGRES_USER=alkaar
POSTGRES_PASSWORD=your-very-secure-random-password
POSTGRES_DB=alkaar
DATABASE_URL=postgresql://alkaar:your-very-secure-random-password@postgres:5432/alkaar
AUTH_SECRET=your-32-char-min-base64-secret
AI_API_KEY=optional-openai-or-gemini-key
```

Generate secrets:
```bash
# AUTH_SECRET (32+ chars)
openssl rand -base64 48

# POSTGRES_PASSWORD (hex avoids URI-reserved characters in DATABASE_URL)
openssl rand -hex 32
```

### 3. Deploy

```bash
./scripts/deploy.sh production
```

This will:
- Build Docker images
- Start PostgreSQL with pgvector
- Initialize database schema
- Start API server on port 4000
- Verify health checks

### 4. Verify Deployment

```bash
# Check health and the web app locally on the server
curl http://localhost:4000/api/health
curl http://localhost:4000/

# After enabling Caddy, check the public HTTPS address
curl https://your-domain.com/api/health

# View logs
docker compose -f docker-compose.prod.yml logs -f api
```

## HTTPS with Caddy (Recommended)

### 1. Configure the domain

Set `DOMAIN` and `EMAIL` in `.env`, and point the domain's DNS records to this server.

### 2. Start Caddy

```bash
docker compose -f docker-compose.prod.yml --profile https up -d caddy
```

Caddy proxies requests to the API container, which serves both the web app and API. It will automatically:
- Obtain TLS certificates from Let's Encrypt
- Redirect HTTP to HTTPS
- Handle certificate renewal

## Database Management

### Backup

```bash
# Create timestamped backup
./scripts/backup.sh

# Or specify custom path
./scripts/backup.sh /backups/alkaar-$(date +%Y%m%d).sql
```

Backups are saved as `.sql.gz` in `./backups/`.

### Restore

```bash
# Restore from backup
./scripts/restore.sh backups/alkaar-backup-20241215-120000.sql.gz
```

### Manual Backup/Restore

```bash
# Backup
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U alkaar alkaar > backup.sql
gzip backup.sql

# Restore
gunzip -c backup.sql.gz | docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U alkaar -d alkaar
```

## Mobile App Configuration

### Android Emulator
- Server URL: `http://10.0.2.2:4000`

### Physical Device
- Find your computer's LAN IP: `ipconfig` (Windows) / `ifconfig` (Mac/Linux)
- Server URL: `http://192.168.x.x:4000`
- Ensure firewall allows port 4000

### iOS Simulator
- Server URL: `http://localhost:4000`

## Updating

```bash
# Pull latest changes
git pull

# Rebuild and deploy
./scripts/deploy.sh production
```

## Monitoring

### Health Checks

```bash
# API health
curl http://localhost:4000/api/health

# Database
docker compose -f docker-compose.prod.yml exec postgres pg_isready -U alkaar
```

### Logs

```bash
# All services
docker compose -f docker-compose.prod.yml logs -f

# Specific service
docker compose -f docker-compose.prod.yml logs -f api
docker compose -f docker-compose.prod.yml logs -f postgres
```

### Metrics (Optional)

Add Prometheus/Grafana for monitoring:
- Expose `/metrics` endpoint in API
- Configure Prometheus to scrape
- Use Grafana dashboards

## Security Checklist

- [ ] Strong `AUTH_SECRET` (32+ chars, base64)
- [ ] Strong `POSTGRES_PASSWORD`
- [ ] `AUTH_SECRET` not committed to git
- [ ] HTTPS enabled via Caddy
- [ ] Firewall: only ports 80, 443, 22 open
- [ ] Regular backups scheduled
- [ ] Docker images updated regularly
- [ ] Non-root user in containers (configured)

## Troubleshooting

### API won't start
```bash
# Check logs
docker compose -f docker-compose.prod.yml logs api

# Common issues:
# - DATABASE_URL wrong
# - AUTH_SECRET not set
# - Port 4000 already in use
```

### Database connection failed
```bash
# Check PostgreSQL logs
docker compose -f docker-compose.prod.yml logs postgres

# Verify connection
docker compose -f docker-compose.prod.yml exec postgres psql -U alkaar -d alkaar -c "SELECT 1"
```

### Mobile app can't connect
- Verify server URL in app settings
- Check firewall allows port 4000
- Use LAN IP for physical devices
- Ensure API accessible from network

### Out of disk space
```bash
# Clean Docker
docker system prune -a --volumes

# Check disk usage
df -h
docker system df
```

## Architecture Overview

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Client    │────▶│    API      │────▶│  PostgreSQL │
│  (Web/PWA)  │     │  (Node.js)  │     │  + pgvector │
└─────────────┘     └─────────────┘     └─────────────┘
                           ▲
                           │
                    ┌─────────────┐
                    │   Mobile    │
                    │  (Expo)     │
                    └─────────────┘
```

### Data Flow

1. **Web/PWA**: Built into the API image and served by the API
2. **Mobile**: Connects directly to API via LAN/Internet
3. **API**: Stateless, stores data in PostgreSQL
4. **PostgreSQL**: Primary data store with pgvector for future AI embeddings
5. **Local JSON**: Fallback when PostgreSQL unavailable

## Scaling Considerations

- **API**: Stateless, can run multiple replicas behind load balancer
- **PostgreSQL**: Vertical scaling, read replicas for heavy read loads
- **pgvector**: For AI embeddings, consider dedicated vector DB at scale
- **File Storage**: Currently JSON in DB, consider S3 for large media

## Support

For issues, check:
1. Logs: `docker compose -f docker-compose.prod.yml logs -f`
2. Health: `curl http://localhost:4000/api/health`
3. Database: `docker compose -f docker-compose.prod.yml exec postgres psql -U alkaar -d alkaar`