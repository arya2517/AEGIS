# AEGIS — Personal AI Assistant

AEGIS (Artificial Engineering & General Intelligent System) is a modular, privacy-first personal AI assistant designed for communication, productivity, device management, coding, vision, voice, and more.

---

## Architecture

```
┌─────────────────────────────────────────────┐
│              AEGIS Frontend                  │
│          React 19 + Vite 8 (JSX)            │
│  14 pages: Dashboard, Chat, Voice, Vision,  │
│  Coding, Skills, Devices, Health, Workflow,  │
│  Tasks, Memory, Permissions, Settings, Log  │
└──────────────────┬──────────────────────────┘
                   │ REST API (/api/v1/)
┌──────────────────▼──────────────────────────┐
│              AEGIS Backend                   │
│          Node.js + Express 5                 │
│                                              │
│  Routes → Controllers → Services            │
│  Middleware: Helmet, CORS, Auth, Rate Limit  │
│  AI: OpenAI, Gemini, Ollama, Mock           │
│  Skills: system_info, time, calculator      │
│  CRUD: Conversations, Tasks, Memory, Audit  │
│  Permission System + Tool Registry           │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│              Database                        │
│           SQLite (sql.js)                    │
│   Users, Conversations, Messages, Memories,  │
│   Permissions, Devices, Tasks, Audit Logs    │
└─────────────────────────────────────────────┘
```

---

## Requirements

- **Node.js** v18+ (tested with v24)
- **npm** v9+
- **Git**
- **Windows** (primary), macOS/Linux compatible

---

## Quick Start

### 1. Clone & Configure

```powershell
git clone <repository-url> D:\AEGIS
cd D:\AEGIS

# Copy environment files
copy .env.example backend\.env
```

### 2. Backend Setup

```powershell
cd D:\AEGIS\backend
npm install
npm run dev       # Development with auto-reload
# OR
npm start         # Production
```

Backend runs at **http://localhost:3000**

### 3. Frontend Setup

```powershell
cd D:\AEGIS\frontend
npm install
npm run dev       # Development with HMR
```

Frontend runs at **http://localhost:5173**

### 4. Verify

```powershell
# Health check
Invoke-RestMethod http://localhost:3000/api/v1/health

# System status (shows all AI providers)
Invoke-RestMethod http://localhost:3000/api/v1/system/status

# Chat
Invoke-RestMethod http://localhost:3000/api/v1/chat -Method POST `
  -Body '{"message":"Hello AEGIS"}' -ContentType "application/json"
```

---

## AI Providers

AEGIS supports multiple AI providers. Set `AI_PROVIDER` in `backend/.env`:

| Provider | Variable | Default Model |
|---|---|---|
| **Mock** (default) | `AI_PROVIDER=mock` | N/A — returns placeholder responses |
| **OpenAI** | `AI_PROVIDER=openai` + `OPENAI_API_KEY` | `gpt-4o-mini` |
| **Google Gemini** | `AI_PROVIDER=gemini` + `GEMINI_API_KEY` | `gemini-2.0-flash` |
| **Ollama** (local) | `AI_PROVIDER=ollama` | `llama3.2` (at `localhost:11434`) |

If the active provider fails, AEGIS automatically falls back to the mock provider.

---

## Environment Variables

See [`.env.example`](.env.example) for all available configuration.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Backend server port |
| `NODE_ENV` | `development` | Environment mode |
| `VITE_API_URL` | `http://localhost:3000` | Backend URL for frontend |
| `AI_PROVIDER` | `mock` | Active AI provider |
| `OPENAI_API_KEY` | — | OpenAI API key |
| `GEMINI_API_KEY` | — | Google Gemini API key |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |
| `AEGIS_API_KEY` | — | Optional API key for endpoint protection |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |
| `LOG_LEVEL` | `info` | Logging level |

---

## API Endpoints (23)

### System

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | AEGIS info |
| `GET` | `/api/v1/health` | Health check |
| `GET` | `/api/v1/system/status` | System status + AI provider info |

### Chat

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/chat` | Send message (multi-turn, conversation aware) |

### Conversations

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/conversations` | List conversations |
| `POST` | `/api/v1/conversations` | Create conversation |
| `GET` | `/api/v1/conversations/:id` | Get conversation with messages |
| `DELETE` | `/api/v1/conversations/:id` | Delete conversation |

### Skills

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/skills` | List available skills |
| `GET` | `/api/v1/skills/:name` | Get skill details |
| `POST` | `/api/v1/skills/execute` | Execute skill (`{ name, params }`) |

### Tasks

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/tasks` | List tasks (optional `?status=pending`) |
| `POST` | `/api/v1/tasks` | Create task |
| `GET` | `/api/v1/tasks/:id` | Get task |
| `PUT` | `/api/v1/tasks/:id` | Update task |
| `DELETE` | `/api/v1/tasks/:id` | Delete task |
| `POST` | `/api/v1/tasks/:id/complete` | Mark task as completed |

### Memory

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/memories` | List memories (optional `?category=`) |
| `POST` | `/api/v1/memories` | Add memory |
| `GET` | `/api/v1/memories/:id` | Get memory |
| `GET` | `/api/v1/memories/search` | Search memories (`?q=query`) |
| `DELETE` | `/api/v1/memories/:id` | Soft-delete memory |

### Audit

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/audit` | List audit logs |
| `GET` | `/api/v1/audit/stats` | Audit statistics by module/action |

---

## Project Structure

```
D:\AEGIS\
├── backend/
│   ├── src/
│   │   ├── server.js              # Entry point
│   │   ├── app.js                 # Express app factory
│   │   ├── routes/                # 8 route files
│   │   ├── controllers/           # 7 controllers
│   │   ├── services/              # 7 services + 3 AI providers
│   │   ├── middleware/            # Auth, CORS, rate limit, validation
│   │   ├── permissions/           # Permission model & service
│   │   ├── tools/                 # Tool/agent architecture
│   │   ├── database/              # SQLite connection + helpers
│   │   └── utils/                 # Logger, response helpers
│   ├── tests/                     # 7 test suites (60 tests)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Root component with 14 routes
│   │   ├── api/                   # 7 API client modules
│   │   ├── hooks/                 # useChat, useVoice, useConnectionStatus
│   │   ├── components/            # Layout, chat, dashboard, common
│   │   └── pages/                 # 14 page components
│   └── package.json
├── database/
│   └── schema.sql                 # Full schema (16 tables, 13 indexes)
├── docs/                          # 8 design documents
└── README.md
```

---

## Features

| Feature | Status | Details |
|---|---|---|
| Chat | ✅ Working | 4 AI providers, multi-turn context, conversation persistence |
| Voice | ✅ Working | Browser Web Speech API (STT + TTS) |
| Skills | ✅ Working | system_info, time, calculator + extensible registry |
| Tasks | ✅ Working | Full CRUD with priorities, status, completion |
| Memory | ✅ Working | CRUD, categories, search, soft-delete |
| Conversations | ✅ Working | Create, list, persist messages, delete |
| Audit Log | ✅ Working | All actions logged to DB, stats endpoint |
| Permissions | ✅ Working | Real browser permission checks + grant UI |
| Settings | ✅ Working | Live system status, all AI providers shown |
| Dashboard | ✅ Working | Feature cards, connection status, quick chat |
| Coding | ✅ Working | Code input, language selector, sends to AI |
| Vision | ✅ UI Ready | Image upload/preview, camera (needs vision AI) |
| Devices | ✅ UI Ready | Management interface (needs device bridge) |
| Health | ✅ UI Ready | Data source cards (needs health provider) |
| Workflow | ✅ UI Ready | Analysis interface |
| Database | ✅ Working | SQLite with 16 tables, auto-init |
| Security | ✅ Working | Helmet, CORS, auth, rate limit, validation, audit |

---

## Security

- **API key auth** — optional endpoint protection via `AEGIS_API_KEY`
- **Helmet** — secure HTTP headers
- **CORS** — configured origin restriction
- **Rate limiting** — 100 req/15min (configurable)
- **Input validation** — all endpoints validated
- **Request tracking** — UUID per request
- **Audit logging** — all actions logged to database
- **No secret exposure** — API keys never logged or sent to frontend
- **Error handling** — no stack traces in production

---

## Testing

```powershell
cd D:\AEGIS\backend
npm test
```

60 tests across 7 suites:

| Suite | Tests | Coverage |
|---|---|---|
| `health.test.js` | 5 | Root, health, status |
| `chat.test.js` | 10 | Messages, validation, mock |
| `security.test.js` | 9 | Headers, CORS, error handling |
| `conversations.test.js` | 8 | CRUD, persistence |
| `skills.test.js` | 10 | List, detail, execute |
| `tasks.test.js` | 9 | CRUD, complete, filter |
| `memory-audit.test.js` | 9 | Memory CRUD, search, audit |

---

## License

ISC

## Author

Arya Solanki
