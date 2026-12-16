# turBO/alkaar

turBO is a personal life operating system for organizing goals, journal entries, writing, entertainment, memories, tasks, habits, and private knowledge. It includes a responsive React web/PWA client and an Expo mobile client backed by an Express API.

## Features

- Daily dashboard with tasks, habits, goals, recent journal entries, and words
- Goals, journal, writing, entertainment, knowledge vault, and memory modules
- Task and habit management with streak tracking
- Quick capture and global search
- Life timeline and “On This Day” memories
- Keyword-based personal archive assistant
- Vault PIN setup and AES-256-GCM private-entry encryption
- Full JSON data export
- Light and dark themes
- Installable progressive web app
- Expo mobile companion app

## Project Structure

```text
.
├── client/              React, Vite, Tailwind CSS, and PWA web app
├── mobile/              Expo React Native mobile app
├── server/              Express API and JSON/PostgreSQL data layer
│   ├── data/            Local JSON database
│   └── db/schema.sql    PostgreSQL and pgvector schema
├── docker-compose.yml   PostgreSQL + pgvector container
└── package.json         Root development commands
```

## Requirements

- Node.js 18 or newer
- npm
- Docker Desktop (optional, for PostgreSQL)
- Expo Go or an Android/iOS emulator (optional, for the mobile app)

## Installation

Install dependencies for each package:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm install --prefix mobile
```

On Windows, run the commands from PowerShell in the project root.

## Environment Configuration

Copy the server example environment file:

```bash
Copy-Item server/.env.example server/.env
```

Available settings:

```dotenv
PORT=4000
<<<<<<< HEAD
DATABASE_URL=postgresql://alkaar:alkaar_dev_password@localhost:5432/alkaar
=======
DATABASE_URL=postgresql://turBO:turBO_dev_password@localhost:5432/turBO
>>>>>>> fc0ad450110c0b3d2675fea930c028a15648be41
AUTH_SECRET=turBO-local-dev-secret-change-me
AI_API_KEY=
```

<<<<<<< HEAD
`PORT` defaults to `4000`. `DATABASE_URL` is optional for local development; when configured, the API uses PostgreSQL. Local JSON is used only as a development fallback. Production requires a working `DATABASE_URL`.
=======
`PORT` defaults to `4000`. `DATABASE_URL` is optional. The API currently falls back to `server/data/turBO-db.json` whenever PostgreSQL is not configured or unreachable. The PostgreSQL schema is prepared for future integration, but it is not yet the active entry store.
>>>>>>> fc0ad450110c0b3d2675fea930c028a15648be41

## Running the Web App

Start both the API and web development server:

```bash
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:4000
- Health check: http://localhost:4000/api/health

Useful root commands:

```bash
npm run dev     # Start API and Vite client
npm run build   # Build the web client
npm start       # Start only the API
npm run mobile  # Start Expo
```

## Running the Mobile App

After starting the API:

```bash
npm run mobile
```

<<<<<<< HEAD
For Expo Go, scan the QR code while your phone and computer are on the same Wi-Fi network. In the mobile app's server settings, use your computer's LAN IP and API port, for example `http://192.168.1.20:4000`. The Android emulator uses `http://10.0.2.2:4000`; that address does not work on a physical phone.

The Android home-screen widget uses custom native code and is not available in Expo Go. Use a development build (`npx expo run:android`) to test the widget.

=======
>>>>>>> fc0ad450110c0b3d2675fea930c028a15648be41
The server URL can be changed from the in-app server settings.

- Android emulator default: `http://10.0.2.2:4000`
- iOS simulator default: `http://localhost:4000`
- Physical device: use the computer’s LAN IP address, for example `http://192.168.1.20:4000`

The API must be reachable from the selected device or emulator.

## Optional PostgreSQL Setup

Start PostgreSQL with pgvector:

```bash
docker compose up -d postgres
```

Docker initializes `server/db/schema.sql`. Then set this value in `server/.env`:

```dotenv
<<<<<<< HEAD
DATABASE_URL=postgresql://alkaar:alkaar_dev_password@localhost:5432/alkaar
=======
DATABASE_URL=postgresql://turBO:turBO_dev_password@localhost:5432/turBO
>>>>>>> fc0ad450110c0b3d2675fea930c028a15648be41
```

Restart the server after changing the environment file.

Stop the database while preserving its data:

```bash
docker compose down
```

Stop it and remove the PostgreSQL volume:

```bash
docker compose down -v
```

## Data Storage and Privacy

By default, application data is stored in:

```text
<<<<<<< HEAD
server/data/alkaar-db.json
=======
server/data/turBO-db.json
>>>>>>> fc0ad450110c0b3d2675fea930c028a15648be41
```

Private entries can be protected with a Vault PIN. The server:

- Stores a salted PIN hash
- Encrypts private entry bodies with AES-256-GCM
- Requires the PIN to unlock an entry
- Removes private entry bodies from normal list responses

Keep the JSON database and your Vault PIN backed up safely. Losing the PIN prevents recovery of encrypted private entries.

Use **Privacy & Backup** in the web app to set the PIN or download `/api/export` as a complete JSON backup.

## Keyboard Shortcuts

- `Ctrl/Cmd + K`: Open global search
- `Ctrl/Cmd + J`: Open quick capture

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | API and store status |
| `GET` | `/api/dashboard` | Dashboard aggregates |
| `GET/POST` | `/api/entries` | List or create entries |
| `PATCH/DELETE` | `/api/entries/:id` | Update or delete an entry |
| `POST` | `/api/entries/:id/unlock` | Unlock a private entry |
| `GET/POST` | `/api/tasks` | List or create tasks |
| `PATCH/DELETE` | `/api/tasks/:id` | Update or delete a task |
| `GET/POST` | `/api/habits` | List or create habits |
| `POST` | `/api/habits/:id/toggle` | Toggle a habit for a date |
| `GET` | `/api/search?q=<text>` | Global search |
| `GET` | `/api/timeline` | Chronological entries |
| `GET` | `/api/on-this-day` | Entries from previous years |
| `POST` | `/api/ai/ask` | Ask the archive assistant |
| `GET` | `/api/export` | Download full JSON backup |

## Production Notes

<<<<<<< HEAD
The production Docker image serves the built web app and API together and requires PostgreSQL. Before deploying publicly:

- Set a unique `AUTH_SECRET` of at least 32 characters and never commit it
- Configure a persistent PostgreSQL database; production does not fall back to local JSON
- Serve the app over HTTPS
- Back up PostgreSQL regularly
=======
This repository is configured for local development. Before deploying publicly:

- Replace `AUTH_SECRET` and never commit real secrets
- Add authentication and authorization to API routes
- Use an externally managed PostgreSQL database
- Run the web build behind a reverse proxy or static host
- Restrict CORS to trusted origins
- Back up `server/data/turBO-db.json` or migrate to PostgreSQL
- Use HTTPS for the API and PWA
>>>>>>> fc0ad450110c0b3d2675fea930c028a15648be41
