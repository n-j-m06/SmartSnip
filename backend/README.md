# SmartSnip — Backend API

The SmartSnip backend is a RESTful API built with Node.js and Express. It manages user authentication, research snippets, webpage metadata extraction, duplicate detection, and AI-assisted research functionality.

It connects the frontend and browser extension to a shared Neon PostgreSQL database.

## ✨ Core Responsibilities

- User registration and authentication.
- JWT-based protected API endpoints.
- Secure password hashing with bcrypt.
- Research snippet CRUD operations.
- Webpage metadata extraction.
- Duplicate snippet detection.
- AI-powered category and tag suggestions.
- AI-based research summarization.
- User-specific data management.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| Neon PostgreSQL | Cloud database |
| pg | PostgreSQL client |
| JWT | Authentication |
| bcrypt | Password hashing |
| OpenAI SDK | AI-powered features |
| CORS | Cross-origin request handling |
| dotenv | Environment configuration |

## 📁 Folder Structure

```text
backend/
│
├── config/
│   ├── database.js
│   └── neon.js
│
├── middleware/
│   └── auth.js
│
├── routes/
│   ├── auth.js
│   └── extension.js
│
├── utils/
│   └── metadata.js
│
├── server.js
├── package.json
└── .env
```

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Neon PostgreSQL account
- OpenAI API key for AI functionality

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file inside the backend directory:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=YOUR_NEON_DATABASE_URL
JWT_SECRET=YOUR_SECRET_KEY
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_MODEL=gpt-5.4-mini
```

Never commit your actual `.env` file or expose API keys and database credentials.

### Run the Backend

```bash
npm run dev
```

Alternatively, use the start script configured in `package.json`.

The local API normally runs at:

```text
http://localhost:5000
```

## 🔐 Authentication

SmartSnip uses JWT authentication and bcrypt password hashing.

### Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Retrieve the authenticated user |

Protected requests require:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## 📚 API Endpoints

### Snippet Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/snippets` | Retrieve the user's snippets |
| POST | `/api/snippets` | Create a snippet |
| PUT | `/api/snippets/:id` | Update a snippet |
| DELETE | `/api/snippets/:id` | Delete a snippet |

### Webpage Metadata

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/metadata` | Extract webpage metadata |

### Extension Integration

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/intelligence/suggest` | Generate category and tag suggestions |
| POST | `/api/snippets/check-duplicates` | Detect potentially similar snippets |

### AI Summarization

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/snippets/:id/summarize` | Generate a snippet summary, key points, and takeaways |

Protected snippet and extension endpoints require valid authentication.

## 🗄️ Database

SmartSnip uses Neon PostgreSQL.

### Main Tables

**users**

Stores user account information:

- `id`
- `name`
- `password_hash`
- `created_at`

**snippets**

Stores each user's research:

- `id`
- `user_id`
- `title`
- `content`
- `url`
- `category`
- `tags`
- `favorite`
- `createdAt`
- `updatedAt`
- `pageTitle`
- `domain`
- `contextText`
- `aiSummary`
- `aiKeyPoints`
- `aiTakeaways`
- `summarizedAt`

Each snippet is associated with a user through `user_id`, keeping individual research libraries separate.

## 🤖 AI Integration

OpenAI API integration supports:

- Automatic category suggestions.
- Research tag suggestions.
- Snippet summarization.
- Key-point extraction.
- Actionable takeaways.

AI features require a valid OpenAI API key and available API usage. Core manual snippet management does not require AI suggestions to be available.

## 🌐 Deployment

The planned backend hosting platform is Render.

Configure the environment variables in the Render dashboard, including:

- `DATABASE_URL`
- `JWT_SECRET`
- `OPENAI_API_KEY` (if AI functionality is enabled)
- `OPENAI_MODEL`
- `FRONTEND_URL`

The deployed frontend and published extension must be allowed by the production CORS configuration.

---

**SmartSnip Backend — Powering your personal research memory.**