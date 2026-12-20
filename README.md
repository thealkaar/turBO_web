# Alkaar (`turBO/alkaar`)

Alkaar is a personal life operating system for organizing goals, journal entries, writing, entertainment, memories, tasks, habits, and private knowledge. It includes a responsive React web/PWA client and an Expo mobile client backed by an Express API.

## Features

- Daily dashboard with tasks, habits, goals, recent journal entries, and words
- Goals, journal, writing, entertainment, knowledge vault, and memory modules
- **Photo attachments** on any memory, journal entry, goal, or note (uploaded to `/api/uploads` on web, URL attachment + preview on mobile)
- Task and habit management with streak tracking
- Quick capture and global search
- Life timeline and "On This Day" memories
- **Divshi — Personal AI Assistant** (uses OpenAI-compatible LLM RAG when `AI_API_KEY` is configured, with smart local archive search fallback)
- Vault PIN setup and AES-256-GCM private-entry encryption
- Full JSON data export

### 📱 12. Cross-Platform Experience

Access turBO across different devices.

- Responsive React web application
- Installable Progressive Web App (PWA)
- Expo React Native mobile companion
- Light and dark themes
- Installable progressive web app
- Expo mobile companion app with Android home-screen widget

## Project Structure

```text
.
├── client/              React, Vite, Tailwind CSS, and PWA web app
├── mobile/              Expo React Native mobile app + Android widget plugin
├── server/              Express API and JSON/PostgreSQL data layer
│   ├── data/            Local JSON database and uploaded photos (`uploads/`)
│   └── db/schema.sql    PostgreSQL and pgvector schema
├── docker-compose.yml   PostgreSQL + pgvector container
└── package.json         Root development commands
```

## Requirements

- Node.js 18 or newer
- npm
- Docker Desktop (optional, for PostgreSQL)
- Expo Go or an Android/iOS emulator (optional, for the mobile app)

### 2. Install Dependencies

Install dependencies for the root project and individual applications.

```bash
# Root dependencies
npm install

# Backend dependencies
npm install --prefix server

# Web dependencies
npm install --prefix client

# Mobile dependencies
npm install --prefix mobile
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` directory.

**Windows PowerShell**

```powershell
Copy-Item server/.env.example server/.env
```

**Linux / macOS**

```bash
cp server/.env.example server/.env
```

Configure the following variables:

```dotenv
PORT=4000
DATABASE_URL=postgresql://alkaar:alkaar_dev_password@localhost:5432/alkaar
AUTH_SECRET=alkaar-local-dev-secret-change-me
# CORS_ORIGINS=https://your-domain.com
# AI_API_KEY=
# AI_BASE_URL=https://api.openai.com/v1
# AI_MODEL=gpt-4o-mini
```

`PORT` defaults to `4000`. `DATABASE_URL` is optional for local development; when configured, the API uses PostgreSQL. Local JSON (`server/data/alkaar-db.json`) is used only as a development fallback. Production requires a working `DATABASE_URL`.

## Running the Web App

Start both the API and web development server:

```bash
npm run dev
```

Once running, access:

| Service | URL |
|---------|-----|
| Web Application | http://localhost:5173 |
| Backend API | http://localhost:4000 |
| API Health Check | http://localhost:4000/api/health |

### Available Commands

```bash
npm run dev     # Start API and Vite client
npm run build   # Build the web client
npm start       # Start only the API
npm run mobile  # Start Expo
npm test        # Run tests
```

## Running the Mobile App

After starting the API:

```bash
npm run mobile
```

For Expo Go, scan the QR code while your phone and computer are on the same Wi-Fi network. In the mobile app's server settings, use your computer's LAN IP and API port, for example `http://192.168.1.20:4000`. The Android emulator uses `http://10.0.2.2:4000`.

The Android home-screen widget uses custom native code and is not available in Expo Go. Use a development build (`npx expo prebuild` then `npx expo run:android`) to test the widget.

To enable native gallery photo picking on mobile later, install:

```bash
cd mobile
npx expo install expo-image-picker
```

## Optional PostgreSQL Setup

Start PostgreSQL with pgvector:

```bash
docker compose up -d postgres
```

Docker initializes `server/db/schema.sql`. Then set `DATABASE_URL` in `server/.env` and restart the server.

> ⚠️ **Warning:** The `-v` option removes the associated Docker volumes and can permanently delete stored database data.

---

## 🔐 Data Storage & Privacy

By default, application data is stored in `server/data/alkaar-db.json` and uploaded photos in `server/data/uploads/`.

Private entries can be protected with a Vault PIN:

- Stores a salted scrypt PIN hash
- Encrypts private entry bodies with AES-256-GCM
- Requires the PIN to unlock an entry
- Removes private entry bodies from normal list responses

## Keyboard Shortcuts

- `Ctrl/Cmd + K`: Open global search
- `Ctrl/Cmd + J`: Open quick capture

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | API and store status |
| `GET` | `/api/profile` | Public user profile (never returns passcode hash) |
| `GET` | `/api/dashboard` | Dashboard aggregates |
| `GET/POST` | `/api/entries` | List or create entries |
| `PATCH/DELETE` | `/api/entries/:id` | Update or delete an entry |
| `POST` | `/api/entries/:id/unlock` | Unlock a private entry |
| `POST` | `/api/uploads` | Upload a base64 photo attachment (max 8 MB) |
| `GET` | `/api/uploads/:filename` | Serve an uploaded photo attachment |
| `GET/POST` | `/api/tasks` | List or create tasks |
| `PATCH/DELETE` | `/api/tasks/:id` | Update or delete a task |
| `GET/POST` | `/api/habits` | List or create habits |
| `POST` | `/api/habits/:id/toggle` | Toggle a habit for a date |
| `GET` | `/api/search?q=<text>` | Global search |
| `GET` | `/api/timeline` | Chronological entries |
| `GET` | `/api/on-this-day` | Entries from previous years |
| `POST` | `/api/ai/ask` | Ask **Divshi**, the personal AI assistant |
| `GET` | `/api/export` | Download full JSON backup |

## Production Notes

The production Docker image serves the built web app and API together and requires PostgreSQL. Before deploying publicly:

- Set a unique `AUTH_SECRET` of at least 32 characters and never commit it
- Configure `CORS_ORIGINS` to your deployed domain(s)
- Configure a persistent PostgreSQL database; production does not fall back to local JSON
- Serve the app over HTTPS
- Back up PostgreSQL and `server/data/uploads/` regularly
