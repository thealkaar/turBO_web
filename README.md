<div align="center">

# 🚀 turBO | Alkaar

### Your Personal Life Operating System

**Organize your life. Capture your thoughts. Track your growth. Preserve your memories.**

A modern, privacy-focused personal life management platform designed to bring everything that matters into one beautiful, organized space.

Built with **React, React Native, Node.js, Express, and PostgreSQL.**

<br/>

![turBO Dashboard](https://github.com/user-attachments/assets/8e75ed3d-0cce-4c14-bf22-690081926a94)

<br/>

[🌐 Live Application](https://alkaar.onrender.com/) &nbsp;•&nbsp;
[✨ Features](#-features) &nbsp;•&nbsp;
[🛠️ Installation](#️-getting-started) &nbsp;•&nbsp;
[📂 Project Structure](#-project-structure)

</div>

---

## 🌟 About turBO

**turBO (Alkaar)** is more than a productivity application. It's a personal operating system designed to help you manage different aspects of your life from one centralized platform.

From tracking goals and building habits to journaling thoughts, organizing knowledge, and preserving memories, turBO provides a space for everything that matters.

Instead of juggling multiple applications, turBO brings your personal ecosystem together.

### 💡 The Idea

> Your life generates thousands of thoughts, experiences, goals, and memories. What if you had one place to organize, understand, and revisit them?

That's the idea behind **turBO**.

**One platform. Your entire life.**

---

## ✨ Features

### 📊 1. Personal Dashboard

Your daily command center.

- View daily tasks and priorities
- Monitor habits and streaks
- Track personal goals
- Access recent journal entries
- Discover saved words and knowledge
- Get an overview of your personal activity

### 🎯 2. Goals & Task Management

Turn your ambitions into actionable progress.

- Create and organize personal goals
- Manage daily tasks
- Update task progress
- Track completed activities
- Keep your priorities organized

### 🔥 3. Habit Tracking

Build consistency through daily actions.

- Create personalized habits
- Track daily habit completion
- Monitor habit streaks
- Maintain consistency over time
- Visualize your personal discipline

### 📔 4. Personal Journal

A private space for your thoughts.

- Capture everyday experiences
- Record reflections and ideas
- Organize journal entries
- Revisit previous experiences
- Keep personal reflections secure

### ✍️ 5. Writing Space

A dedicated environment for creative expression.

- Save personal writing
- Organize ideas and drafts
- Maintain a collection of written content
- Revisit and improve previous work

### 🧠 6. Personal Knowledge Vault

Your personal knowledge repository.

- Store useful information
- Save important notes
- Organize learning resources
- Build a searchable knowledge archive
- Protect sensitive entries using a Vault PIN

### 🎬 7. Entertainment Tracker

Keep your personal entertainment collection organized.

- Maintain entertainment-related entries
- Save personal recommendations
- Record interesting discoveries
- Revisit your entertainment collection

### 📸 8. Memories & Life Timeline

Your experiences deserve to be remembered.

- Preserve meaningful memories
- Explore entries chronologically
- Revisit important moments
- Discover memories through **On This Day**
- Build a personal timeline of your life

### 🤖 9. Personal Archive Assistant

Interact with your personal information.

- Ask questions about your saved content
- Find relevant information from your archive
- Discover related entries
- Retrieve information through keyword-based search

> **Note:** The archive assistant currently uses keyword-based retrieval.

### 🔍 10. Global Search & Quick Capture

Capture information without interrupting your workflow.

- Search across personal content
- Quickly create new entries
- Access information from one search interface
- Use keyboard shortcuts for faster navigation

### 🔐 11. Privacy & Security

Your personal information should remain personal.

- Vault PIN protection
- Salted PIN hashing
- AES-256-GCM encryption for private entries
- PIN-based unlocking
- Private content excluded from normal list responses
- Full JSON data export

### 📱 12. Cross-Platform Experience

Access turBO across different devices.

- Responsive React web application
- Installable Progressive Web App (PWA)
- Expo React Native mobile companion
- Light and dark themes
- Mobile-friendly interface

---

## 🛠️ Tech Stack

turBO uses a modern full-stack JavaScript architecture.

| Layer | Technology |
|-------|------------|
| Web Frontend | React |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Mobile Application | React Native |
| Mobile Framework | Expo |
| Backend | Node.js |
| API Framework | Express.js |
| Database | PostgreSQL |
| Vector Extension | pgvector |
| Development Storage | JSON |
| Encryption | AES-256-GCM |
| Containerization | Docker |
| Web App | Progressive Web App (PWA) |

---

## 🏗️ Architecture

The application consists of three main components.

### Frontend

The React application provides the browser-based interface for managing personal information.

### Backend

An Express REST API handles application logic, data operations, privacy features, and communication with storage.

### Mobile

The Expo React Native application provides a mobile interface that connects to the same backend API.

### Data Layer

The backend supports PostgreSQL for persistent storage and a local JSON development fallback.

**Application Flow**

```text
     React Web App / PWA
             |
             |
             v
      Express REST API
             ^
             |
             |
      Expo Mobile App

             |
             v
       Data Storage
             |
       +-----+------+
       |            |
       v            v
   PostgreSQL    Local JSON
   (Production)  (Development)
```

---

## 📂 Project Structure

```text
turBO/
│
├── client/                    # React web application
│   ├── src/                   # Web application source
│   └── ...
│
├── mobile/                    # Expo React Native app
│   └── ...
│
├── server/                    # Express backend
│   │
│   ├── data/                  # Local JSON database
│   │   └── alkaar-db.json
│   │
│   ├── db/
│   │   └── schema.sql         # PostgreSQL schema
│   │
│   └── .env.example           # Environment template
│
├── docker-compose.yml         # PostgreSQL + pgvector
│
├── package.json               # Root development scripts
│
└── README.md                  # Project documentation
```

---

## ⚙️ Getting Started

Follow these instructions to run turBO locally.

### Prerequisites

Make sure you have the following installed:

- **Node.js** version 18 or newer
- **npm**
- **Git**
- **Docker Desktop** (optional, for PostgreSQL)
- **Expo Go** or an Android/iOS emulator (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/thealkaar/turBO_web.git

cd turBO_web
```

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

AUTH_SECRET=replace-with-a-long-random-secret

AI_API_KEY=
```

**Environment Variables**

| Variable | Description |
|----------|-------------|
| `PORT` | Backend API port |
| `DATABASE_URL` | PostgreSQL connection URL |
| `AUTH_SECRET` | Application authentication secret |
| `AI_API_KEY` | Optional AI API configuration |

> **Important:** Never commit your actual `.env` file or production secrets to GitHub.

For local development, PostgreSQL is optional. Production requires a working PostgreSQL connection.

---

## 💻 Running the Web Application

Start the API and web development server together:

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
# Start backend and frontend
npm run dev

# Build the web application
npm run build

# Start backend only
npm start

# Start Expo mobile application
npm run mobile
```

---

## 📱 Running the Mobile Application

turBO also includes an Expo React Native mobile companion.

### Step 1: Start the Backend

Make sure the Express API is running.

```bash
npm start
```

### Step 2: Start Expo

```bash
npm run mobile
```

### Step 3: Connect Your Device

For Expo Go:

1. Connect your phone and computer to the same Wi-Fi network.
2. Open Expo Go.
3. Scan the QR code displayed by Expo.
4. Configure the API address in the mobile app's server settings.

### API Addresses

| Environment | API URL |
|------------|---------|
| Android Emulator | `http://10.0.2.2:4000` |
| iOS Simulator | `http://localhost:4000` |
| Physical Device | `http://YOUR_LAN_IP:4000` |

Example:

```text
http://192.168.1.20:4000
```

> The backend must be accessible from your mobile device.

### Android Home-Screen Widget

The Android home-screen widget uses custom native code.

It is not available in Expo Go.

Use a development build to test it:

```bash
npx expo run:android
```

---

## 🗄️ PostgreSQL Setup

turBO supports PostgreSQL with the pgvector extension.

### Start PostgreSQL

```bash
docker compose up -d postgres
```

Docker initializes the database using:

```text
server/db/schema.sql
```

### Configure the Database

Set `DATABASE_URL` inside `server/.env`.

```dotenv
DATABASE_URL=postgresql://alkaar:alkaar_dev_password@localhost:5432/alkaar
```

Restart the backend after updating the environment variables.

### Stop PostgreSQL

Preserve existing database data:

```bash
docker compose down
```

Remove containers and database volumes:

```bash
docker compose down -v
```

> ⚠️ **Warning:** The `-v` option removes the associated Docker volumes and can permanently delete stored database data.

---

## 🔐 Data Storage & Privacy

Privacy is an important part of turBO.

### Local Development Storage

The local JSON database is stored at:

```text
server/data/alkaar-db.json
```

When PostgreSQL is not configured, this file can be used as a development fallback.

Production deployments require PostgreSQL.

### Vault Protection

Sensitive information can be protected using a Vault PIN.

The backend:

1. Stores a salted hash of the Vault PIN.
2. Encrypts private entry bodies using AES-256-GCM.
3. Requires PIN verification to unlock protected entries.
4. Excludes private entry bodies from normal list responses.

### Data Backup

turBO supports exporting personal information as JSON.

Navigate to:

**Privacy & Backup → Export Data**

Alternatively, use:

```http
GET /api/export
```

> ⚠️ Keep your Vault PIN and backups safe. Losing the PIN can make encrypted private entries unrecoverable.

---

## ⌨️ Keyboard Shortcuts

Navigate faster using built
