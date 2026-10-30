# AEGIS REST API Specification

**Version:** 1.0.0 (Release Candidate)  
**Base URL:** `http://localhost:3000`  
**API Prefix:** `/api/v1`  
**Content-Type:** `application/json`  
**Tracing Header:** `X-Request-Id` (UUIDv4 returned on all responses)

---

## 1. Response Envelope Standards

All endpoints adhere to a standardized JSON response envelope:

### Success Response Format
```json
{
  "success": true,
  "data": { ... },
  "request_id": "9f14d164-c8a9-466f-98b2-3d68e3c9b47a"
}
```

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description of error"
  },
  "request_id": "9f14d164-c8a9-466f-98b2-3d68e3c9b47a"
}
```

---

## 2. Verified Endpoints Matrix

### 2.1 System & Health

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API service root descriptor and status | `200` |
| `GET` | `/api/v1/health` | Service uptime and health verification | `200` |
| `GET` | `/api/v1/system/status` | Comprehensive subsystem telemetry (AI, DB, Voice, Vision, Skills) | `200` |

---

### 2.2 Chat & Conversations

| Method | Endpoint | Description | Payload / Params |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/chat` | Send message to active AI model | `{ "message": "string", "conversation_id": "uuid?" }` |
| `GET` | `/api/v1/conversations` | List conversation threads | `?limit=50` |
| `POST` | `/api/v1/conversations` | Create a new conversation | `{ "title": "string?" }` |
| `GET` | `/api/v1/conversations/:id` | Fetch conversation messages | `:id` (UUID) |
| `DELETE` | `/api/v1/conversations/:id` | Delete conversation thread | `:id` (UUID) |

---

### 2.3 Multimodal Vision

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/vision/analyze` | Visual scene analysis | `{ "image": "data:image/...;base64,...", "prompt": "string?" }` |
| `POST` | `/api/v1/vision/ocr` | Optical character text extraction | `{ "image": "data:image/...;base64,..." }` |

---

### 2.4 Device Management & IoT

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/devices` | List paired IoT devices | None |
| `POST` | `/api/v1/devices/discover` | Scan local network for devices | None |
| `POST` | `/api/v1/devices` | Pair new device | `{ "name": "Plug", "type": "Smart Plug", "network_identifier": "IP" }` |
| `POST` | `/api/v1/devices/:id/command` | Execute device command | `{ "command": "toggle|set_state", "params": {} }` |
| `DELETE` | `/api/v1/devices/:id` | Unpair device | `:id` (UUID) |

---

### 2.5 Health & Wellness Telemetry

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health-data/summary` | Aggregated wellness dashboard | None |
| `GET` | `/api/v1/health-data/records` | List telemetry records | `?type=steps&limit=50` |
| `POST` | `/api/v1/health-data/records` | Log manual health entry | `{ "record_type": "steps", "value": { "count": 5000 }, "source": "manual" }` |
| `POST` | `/api/v1/health-data/sync` | Sync wearable data source | `{ "source": "Apple Health|Google Fit" }` |
| `GET` | `/api/v1/health-data/insights` | AI-generated wellness tips | None |

---

### 2.6 Productivity & Workflow Intelligence

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/workflow/status` | Monitoring state (enabled/disabled) | None |
| `POST` | `/api/v1/workflow/toggle` | Toggle tracking state | None |
| `GET` | `/api/v1/workflow/events` | List recorded desktop events | `?limit=100` |
| `POST` | `/api/v1/workflow/events` | Log an activity event | `{ "application": "VS Code", "event_type": "coding" }` |
| `GET` | `/api/v1/workflow/summary` | Productivity Index & breakdown | None |
| `GET` | `/api/v1/workflow/recommendations` | Workflow intelligence tips | None |

---

### 2.7 Skills & Tool Execution

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/skills` | List registered tools and capabilities | None |
| `POST` | `/api/v1/skills/execute` | Execute authorized tool | `{ "skill": "calculator|time|system_info", "parameters": {} }` |

---

### 2.8 Task Management

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/tasks` | List tasks | `?status=pending|completed` |
| `POST` | `/api/v1/tasks` | Create new task | `{ "title": "string", "priority": "high", "schedule": {} }` |
| `GET` | `/api/v1/tasks/:id` | Fetch task details | `:id` (UUID) |
| `PUT` | `/api/v1/tasks/:id` | Update task record | `{ "title": "string?", "status": "string?" }` |
| `POST` | `/api/v1/tasks/:id/complete`| Mark task as completed | `:id` (UUID) |
| `DELETE` | `/api/v1/tasks/:id` | Delete task | `:id` (UUID) |

---

### 2.9 Memory Management

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/memories` | List stored memories | `?category=preferences` |
| `POST` | `/api/v1/memories` | Store new memory | `{ "content": "string", "category": "preferences" }` |
| `GET` | `/api/v1/memories/search` | Full-text memory search | `?q=query_string` |
| `GET` | `/api/v1/memories/:id` | Fetch memory item | `:id` (UUID) |
| `DELETE` | `/api/v1/memories/:id` | Soft-delete memory | `:id` (UUID) |

---

### 2.10 Permissions Management

| Method | Endpoint | Description | Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/permissions` | List all subsystem permissions | None |
| `POST` | `/api/v1/permissions/:category/grant` | Grant subsystem permission | `:category` (e.g. `device_control`) |
| `POST` | `/api/v1/permissions/:category/revoke`| Revoke subsystem permission | `:category` (e.g. `device_control`) |

---

### 2.11 Settings & Runtime Provider Configuration

| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/settings` | Read current system settings | None |
| `PUT` | `/api/v1/settings` | Update settings & switch AI provider | `{ "ai_provider": "gemini|mock|openai|ollama", "theme": "dark" }` |

---

### 2.12 Audit Logging

| Method | Endpoint | Description | Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/audit` | List audit log records | `?module=chat&limit=50` |
| `GET` | `/api/v1/audit/stats` | Activity summary counts | None |


---

### 2.13 Multi-User Authentication & Account Management

| Method | Endpoint | Description | Auth Required | Payload |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register new user account & set session cookie | No | `{ "username": "string", "email": "string", "password": "string", "confirmPassword": "string", "fullName": "string?" }` |
| `POST` | `/api/v1/auth/login` | Authenticate user, rotate session & set cookie | No | `{ "identifier": "username or email", "password": "string", "rememberMe": "boolean?" }` |
| `GET` | `/api/v1/auth/me` | Fetch active authenticated user profile | Yes (Cookie / Bearer) | None |
| `PUT` | `/api/v1/auth/profile` | Update operator display name / email | Yes (Cookie / Bearer) | `{ "displayName": "string?", "email": "string?" }` |
| `PUT` | `/api/v1/auth/password` | Rotate operator security passkey | Yes (Cookie / Bearer) | `{ "currentPassword": "string", "newPassword": "string", "confirmPassword": "string" }` |
| `POST` | `/api/v1/auth/logout` | Revoke active session in SQLite & clear cookie | Yes (Cookie / Bearer) | None |

#### Authentication Error Codes
- `UNAUTHORIZED` (401): Request missing valid session cookie or token.
- `FORBIDDEN` (403): Consequential action not permitted, remote access blocked, or CSRF origin failure.
- `ACCOUNT_EXISTS` (409): Username or email address is already registered on this instance.
- `WEAK_PASSWORD` (400): Password fails complexity requirements (8+ chars, upper, lower, number).
- `PASSWORD_MISMATCH` (400): `password` does not match `confirmPassword`.
- `INVALID_CREDENTIALS` (401): Generic timing-safe error for bad username, email, or password.
- `TOO_MANY_REQUESTS` (429): Rate limit exceeded on authentication endpoints (max 20 attempts / 15m).
