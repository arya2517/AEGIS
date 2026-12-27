# AEGIS — Personal AI Assistant

AEGIS (Artificial Engineering & General Intelligent System) is a modular, privacy-first personal AI assistant designed for communication, productivity, device management, coding, vision, voice, and more.

---

## Architecture

```
┌─────────────────────────────────────────────┐
│              AEGIS Frontend                  │
│          React 19 + Vite 8 (JSX)            │
│  Ask AEGIS, Voice, Vision, Coding, Skills,   │
│  Devices, Health, Workflow, Tasks, Memory,   │
│  Permissions, Settings, Activity Log,        │
│  Account & Security, Login & Register        │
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

## API Endpoints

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

### Vision

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/vision/analyze` | Analyze image with prompt (multimodal AI) |
| `POST` | `/api/v1/vision/ocr` | Extract text/code from image |

### File Analysis

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/files/analyze-rar` | Read text and code files from a RAR archive (requires WinRAR on the backend host) |

### Devices

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/devices` | List authorized & connected devices |
| `POST` | `/api/v1/devices/discover` | Discover devices on local network |
| `POST` | `/api/v1/devices` | Pair new device |
| `GET` | `/api/v1/devices/:id` | Get device details |
| `DELETE` | `/api/v1/devices/:id` | Unpair device |
| `POST` | `/api/v1/devices/:id/command` | Execute device command (e.g. toggle, restart) |

### Health & Telemetry

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/health-data/summary` | Today's aggregated wellness metrics |
| `GET` | `/api/v1/health-data/records` | List health telemetry records |
| `POST` | `/api/v1/health-data/records` | Log new metric (steps, sleep, heart rate, hydration) |
| `POST` | `/api/v1/health-data/sync` | Sync data from connected source |
| `GET` | `/api/v1/health-data/insights` | AI-generated wellness tips |

### Workflow & Productivity

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/workflow/status` | Workflow tracking state & active workspace |
| `POST` | `/api/v1/workflow/toggle` | Enable or pause workflow analysis |
| `GET` | `/api/v1/workflow/events` | List application activity switches |
| `POST` | `/api/v1/workflow/events` | Log workspace activity event |
| `GET` | `/api/v1/workflow/summary` | Productivity index & category breakdown |
| `GET` | `/api/v1/workflow/recommendations` | Intelligent workflow recommendations |

### Permissions

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/permissions` | List all system permission states |
| `POST` | `/api/v1/permissions/:category/grant` | Grant specific permission |
| `POST` | `/api/v1/permissions/:category/revoke` | Revoke specific permission |
| `POST` | `/api/v1/permissions/:category/request` | Request permission |

### Settings

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/settings` | Get system preferences & active AI provider |
| `PUT` | `/api/v1/settings` | Update settings (including live AI provider switch) |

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

### Authentication & Account Management

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Register new user account |
| `POST` | `/api/v1/auth/login` | Authenticate & establish session cookie |
| `GET` | `/api/v1/auth/me` | Fetch active user profile |
| `PUT` | `/api/v1/auth/profile` | Update operator display name / email |
| `PUT` | `/api/v1/auth/password` | Securely rotate password |
| `POST` | `/api/v1/auth/logout` | Terminate session & clear cookie |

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

## Documentation

Comprehensive engineering, architectural, and operational documentation is available in the `docs/` directory:

| Document | Description |
|---|---|
| [`docs/QUALITY_AUDIT.md`](docs/QUALITY_AUDIT.md) | Complete engineering audit, bug inventory, and root-cause fixes |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System components, Mermaid architecture diagrams, and data flows |
| [`docs/SETUP.md`](docs/SETUP.md) | Clean installation, Windows setup, environment config, and Docker |
| [`docs/API.md`](docs/API.md) | Complete verified REST API endpoint contracts and payloads |
| [`docs/TESTING.md`](docs/TESTING.md) | Automated testing report, test suite matrix, and static analysis |
| [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md) | Threat model, least-privilege security review, and risk mitigations |
| [`docs/FINAL_QUALITY_REPORT.md`](docs/FINAL_QUALITY_REPORT.md) | Executive release candidate quality report and verification matrix |

---

## Features

| Feature | Status | Details |
|---|---|---|
| Chat | ✅ Working | 4 AI providers, multi-turn context, ChatGPT-style syntax-highlighted code blocks with copy button |
| Voice | ✅ Working | Browser Web Speech API (STT + TTS) with Brave privacy detection |
| Skills | ✅ Working | system_info, time, AST-safe calculator + extensible registry |
| Tasks | ✅ Working | Full CRUD with priorities, status, completion |
| Memory | ✅ Working | CRUD, categories, search, soft-delete |
| Conversations | ✅ Working | Create, list, persist messages, delete |
| Audit Log | ✅ Working | All actions logged to DB, stats endpoint |
| Permissions | ✅ Working | Browser permission queries + backend database permissions grant/revoke API |
| Settings | ✅ Working | Live system telemetry, dynamic AI provider switcher, theme & privacy preferences |
| Ask AEGIS | ✅ Working | Chat-first home, conversation history, prompt starters, and file attachments |
| Coding | ✅ Working | Code input, language selector, AI explanation, debug, tests, and formatted code blocks |
| Vision | ✅ Working | Multimodal AI vision analysis (Gemini & OpenAI + Mock), OCR text extraction, live camera |
| Devices | ✅ Working | IoT/smart device discovery, pairing, unpairing, and permission-audited command execution |
| Health | ✅ Working | Health telemetry tracking (steps, sleep, heart rate, hydration), source sync & AI wellness insights |
| Workflow | ✅ Working | Background productivity observer, focus scoring, category breakdown & intelligent recommendations |
| Database | ✅ Working | SQLite (sql.js) with 16 tables, auto-init & schema persistence |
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

15 test suites covering core, security, provider fallbacks, and integrated features:

| Suite | Focus | Tests |
|---|---|:---:|
| `integration.test.js` | End-to-end integration across all 12 modules | 21 |
| `providers.test.js` | Mock, Gemini, OpenAI, Ollama, dynamic switching, failover | 11 |
| `chat.test.js` | Messages, validation, mock provider | 10 |
| `security.test.js` | Headers, CORS, rate limits, error handling, input sanitization | 10 |
| `tasks.test.js` | CRUD, complete, status filtering | 9 |
| `memory-audit.test.js` | Memory CRUD, search, soft deletion, audit logging | 9 |
| `conversations.test.js` | Thread CRUD, message persistence | 8 |
| `skills.test.js` | Registry, AST-safe calculator, details, execution | 7 |
| `devices.test.js` | Discovery, pairing, unpairing, permission-audited commands | 5 |
| `workflow.test.js` | Status toggle, event tracking, recommendations | 5 |
| `health.test.js` | Root, health, subsystem status, X-Request-Id | 5 |
| `healthData.test.js` | Telemetry summary, logging, source sync | 4 |
| `vision.test.js` | Image analysis, OCR, validation | 3 |
| `permissions.test.js` | Permission checks, grant & revoke | 3 |
| `settings.test.js` | System settings update & retrieval | 2 |
| **Total** | **15 Suites** | **114 Passing** |

---

## License

ISC

## Author

Arya Solanki
