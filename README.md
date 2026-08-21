# Hintro Backend — Meeting Intelligence Service

A backend API that helps users store meetings, extract AI-powered insights and action items from meeting notes, track follow-ups, detect overdue tasks, and send automated reminders via Telegram.

Built as a self-directed learning project to develop backend engineering skills — authentication, relational database design, AI integration, and third-party API integration.

## Tech Stack

- **Node.js** + **Express** — server and routing
- **PostgreSQL** (via `pg`) — database
- **JWT** (`jsonwebtoken`) + **bcrypt** — authentication
- **Google Gemini API** (`@google/generative-ai`) — AI meeting analysis
- **node-cron** — scheduled background jobs
- **Telegram Bot API** (via `axios`) — reminder notifications

## Features

- User signup/login with JWT-based authentication
- Full CRUD for meetings (scoped to the logged-in user)
- Full CRUD for action items, with filtering by status, assignee, and meeting
- AI-powered meeting analysis: generates a summary, decisions, follow-ups, and automatically extracts action items from meeting notes (grounded in the notes text — the AI is explicitly instructed not to invent information not present in the notes)
- Overdue action item detection
- Scheduled reminder job (runs hourly) that checks for overdue items and sends a Telegram message for each

## Setup Instructions

### Prerequisites
- Node.js installed
- PostgreSQL installed (or a cloud PostgreSQL instance)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
- A Telegram bot token (created via [@BotFather](https://t.me/BotFather)) and your Telegram chat ID

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd hintro-backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up the database

Create the database:
```sql
CREATE DATABASE hintro_db;
```

Connect to it (`\c hintro_db`) and create the tables:

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE meetings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  title VARCHAR(255) NOT NULL,
  notes TEXT,
  meeting_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE action_items (
  id SERIAL PRIMARY KEY,
  meeting_id INTEGER REFERENCES meetings(id),
  user_id INTEGER REFERENCES users(id),
  task VARCHAR(500) NOT NULL,
  assignee VARCHAR(255),
  status VARCHAR(50) DEFAULT 'PENDING',
  due_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 4. Environment variables

Create a `.env` file in the project root:

```
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hintro_db
JWT_SECRET=your_random_secret_string
GEMINI_API_KEY=your_gemini_api_key
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_telegram_chat_id
PORT=5000
```

### 5. Run locally
```bash
node src/server.js
```
Server runs on `http://localhost:5000`.

## API Usage Examples

### Sign up
```
POST /api/auth/signup
Content-Type: application/json

{ "email": "user@example.com", "password": "yourpassword" }
```

### Log in
```
POST /api/auth/login
Content-Type: application/json

{ "email": "user@example.com", "password": "yourpassword" }
```
Returns a JWT token. Include it on all subsequent requests as:
```
Authorization: Bearer <token>
```

### Create a meeting
```
POST /api/meetings
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Sprint Planning",
  "notes": "We discussed the roadmap. Alice will prepare release notes by Friday.",
  "meeting_date": "2026-08-20T10:00:00"
}
```

### Get all meetings
```
GET /api/meetings
Authorization: Bearer <token>
```

### Get / delete a specific meeting
```
GET /api/meetings/:id
DELETE /api/meetings/:id
Authorization: Bearer <token>
```

### Analyze a meeting with AI
```
POST /api/meetings/:id/analyse
Authorization: Bearer <token>
```
Returns a generated summary, decisions, follow-ups, and automatically saves extracted action items to the database.

### Action items
```
POST /api/action-items          — create manually
GET /api/action-items           — list all (supports ?status=, ?assignee=, ?meeting_id= filters)
GET /api/action-items/overdue   — list overdue items
PATCH /api/action-items/:id/status  — update status (PENDING / IN_PROGRESS / COMPLETED)
```
All require `Authorization: Bearer <token>`.

## Deployment

Deployed on [Render](https://render.com):
- Web service running `node src/server.js`
- Render-hosted PostgreSQL instance
- Environment variables configured in the Render dashboard

## Known Limitations

- AI grounding relies on prompt instructions rather than structured transcript-timestamp citations (the app stores plain meeting notes rather than a timestamped transcript).
- The reminder cron job currently checks overdue items system-wide and sends to a single configured Telegram chat, rather than routing reminders per-user — a reasonable simplification for a single-user learning project, but would need per-user chat mapping for multi-user production use.
- No automated test suite yet.

## Live Deployment

- **API base URL:** https://hintro-backend-n6ll.onrender.com
- **Health check:** https://hintro-backend-n6ll.onrender.com/health

Note: this is deployed on Render's free tier, which spins down after inactivity — the first request after idle time may take 30-60 seconds to respond while the service wakes up.

## Author

Built by Anika Sachdev as a self-directed backend learning project.
