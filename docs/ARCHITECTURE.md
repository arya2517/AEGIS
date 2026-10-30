# AEGIS System Architecture

**Version:** 1.0.0 (Release Candidate)  
**System:** Artificial Engineering & General Intelligent System  
**Pattern:** Modular Layered Monolith with Pluggable AI Adapters

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Frontend Client (React 19 + Vite 8)"]
        UI["UI Layer (14 Distinct Dashboards & Pages)"]
        Components["Component Library & MarkdownRenderer"]
        Hooks["State & Effect Hooks (useChat, useVoice, useConnectionStatus)"]
        APIClient["API Client (JSON REST over HTTP/Fetch)"]
        UI --> Components
        UI --> Hooks
        Hooks --> APIClient
    end

    subgraph API ["Backend API Server (Express 5.2.1)"]
        Security["Security Layer: Helmet, CORS, RateLimiter, RequestId, Auth"]
        Router["Express Router (/api/v1)"]
        Controllers["Controller Tier (12 Resource Controllers)"]
        Services["Service Tier (Domain Business Logic & Policies)"]
        Permissions["Permission Guard (Least-Privilege System Grants)"]
        Audit["Audit Logger (Structured Action Recording)"]

        Security --> Router
        Router --> Controllers
        Controllers --> Services
        Services --> Permissions
        Services --> Audit
    end

    subgraph AI ["AI Provider Integration Tier"]
        AIService["AI Service Manager (Dynamic Runtime Switching)"]
        MockAdapter["Mock Provider (Offline Deterministic Development)"]
        GeminiAdapter["Google Gemini Adapter (Multi-Model Resilient Cascade)"]
        OpenAIAdapter["OpenAI Adapter (GPT-4o Mini / Vision)"]
        OllamaAdapter["Ollama Adapter (Local Privacy-First LLMs)"]

        AIService --> MockAdapter
        AIService --> GeminiAdapter
        AIService --> OpenAIAdapter
        AIService --> OllamaAdapter
    end

    subgraph Data ["Data & Persistence Layer"]
        DB["SQLite Database Engine (sql.js Wasm/Pure JS)"]
        Schema["Schema (12 Tables, Foreign Keys, Indexes)"]
        Disk["Persistence Store (aegis.sqlite / :memory:)"]

        DB --> Schema
        DB --> Disk
    end

    APIClient -->|HTTP / JSON| Security
    Services --> AIService
    Services --> DB
```

---

## 2. Core Architectural Principles

1. **Local-First & Privacy by Default:** All user memory, health records, device controls, and task telemetry remain stored locally on the user's host machine in SQLite. No telemetric phone-home or third-party tracking is embedded.
2. **Pluggable AI Integration:** The core application operates identically regardless of whether the active AI provider is Mock (fully offline), Ollama (local private model), Gemini (Google Cloud), or OpenAI. Switching providers in Settings updates runtime routing dynamically without requiring a server reboot.
3. **Resilient Failover:** AI calls implement bounded per-model timeouts (15s) and automated candidate failover. If a cloud model experiences demand spikes or quota exhaustion, AEGIS cascades to the next candidate model or falls back to clear, honest diagnostic reporting rather than hanging the client.
4. **Least-Privilege Security:** Subsystem actions (such as sending commands to smart IoT devices or accessing visual peripherals) enforce permission checks verified against the `permissions` database table. Permissions are denied by default until explicitly granted by the user.
5. **No Native Compilation Dependencies:** The database layer utilizes `sql.js`, eliminating node-gyp, Python, or Visual Studio C++ toolchain requirements on Windows.

---

## 3. Subsystem Breakdown

### 3.1 AI Provider Subsystem
- **Location:** `backend/src/services/ai.service.js`, `backend/src/services/providers/`
- **Responsibilities:**
  - Manages active provider state in memory and synchronizes with `system_settings`.
  - Normalizes prompts, conversation history (last 10 turns), and system instructions.
  - Multi-candidate failover cascade: `gemini-3.5-flash` → `gemini-3.6-flash` → `gemini-3.7-flash` → `gemini-3.1-flash-lite`.
  - Multimodal Vision: Handles Base64 image payload encoding for scene interpretation and OCR.

### 3.2 Chat & Conversation Subsystem
- **Location:** `backend/src/controllers/chat.controller.js`, `backend/src/services/conversation.service.js`
- **Responsibilities:**
  - Validates user input (`message` length ≤ 10,000 characters, non-empty).
  - Persists messages and conversation threads with foreign-key cascade integrity.
  - Returns structured responses with model attribution and `fallback` indicator flags.

### 3.3 Device Management & IoT Subsystem
- **Location:** `backend/src/controllers/devices.controller.js`, `backend/src/services/devices.service.js`
- **Responsibilities:**
  - Discovers local network IoT devices (Smart Lights, Plugs, Thermostats, Audio).
  - Manages pairing, unpairing, and status tracking.
  - Enforces `device_control` permission before executing toggle/brightness/temperature commands.

### 3.4 Health & Telemetry Subsystem
- **Location:** `backend/src/controllers/healthData.controller.js`, `backend/src/services/healthData.service.js`
- **Responsibilities:**
  - Aggregates activity metrics (steps, sleep quality, resting heart rate, hydration).
  - Provides sync adapters for Apple Health, Google Fit, and manual telemetry logging.
  - Generates context-aware wellness summaries.

### 3.5 Productivity & Workflow Subsystem
- **Location:** `backend/src/controllers/workflow.controller.js`, `backend/src/services/workflow.service.js`
- **Responsibilities:**
  - Monitors and categorizes desktop activity events (Development, Communications, Research, Focus).
  - Calculates real-time Productivity Index percentages.
  - Provides intelligent workflow recommendations and break suggestions.

### 3.6 Skills & Tool Execution Subsystem
- **Location:** `backend/src/controllers/skills.controller.js`, `backend/src/services/skills.service.js`
- **Responsibilities:**
  - Discovers and registers tool capabilities (`system_info`, `calculator`, `time`).
  - Implements AST-safe math evaluation without `eval()` or arbitrary command injection.

### 3.7 Security & Audit Subsystem
- **Location:** `backend/src/middleware/`, `backend/src/services/audit.service.js`
- **Responsibilities:**
  - Generates UUID `X-Request-Id` for distributed request tracing.
  - Applies Helmet HTTP security headers and CORS protection.
  - Implements sliding window rate limiting (100 req / 15 min).
  - Records structured, immutable audit log entries for all state mutations.

---

## 4. Data Flow Specifications

### 4.1 Chat Query Lifecycle
1. User enters text in `ChatInput.jsx`.
2. `useChat.js` dispatches `POST /api/v1/chat` with message and `conversation_id`.
3. `requestId` middleware stamps request with UUID.
4. `rateLimiter` validates client request frequency.
5. `validator.js` validates payload length and type.
6. `chat.controller.js` invokes `aiService.generateResponse()`.
7. `aiService` routes to active provider (e.g. `GeminiProvider`).
8. `GeminiProvider` queries model with ChatGPT-grade formatting prompt.
9. `conversation.service.js` persists both user query and assistant response to SQLite.
10. `audit.service.js` records `send_message` audit entry.
11. Response returned to client and rendered via `MarkdownRenderer.jsx` with syntax highlighting and copy controls.


---

## 5. Multi-User Authentication & Authorization Subsystem

### 5.1 Overview & Threat Model
AEGIS supports secure multi-user operations with complete data isolation between operator accounts. The system enforces:
- **Server-Derived Identity:** Identity (`req.user.id`) is strictly extracted from verified session cookies or master API keys. Any client-provided `user_id` fields are stripped before processing to prevent Broken Object-Level Authorization (BOLA).
- **Session Tokens over LocalStorage:** Sessions are stored exclusively in cryptographically generated server-side SQLite records and delivered via `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies. Tokens cannot be accessed via JavaScript (`document.cookie`), preventing XSS exfiltration.
- **CSRF Defense:** State-changing requests (`POST`, `PUT`, `DELETE`, `PATCH`) validate origin headers against configured CORS origins to block cross-site request forgery attacks.

### 5.2 Password Security & Cryptography
- **Hashing Function:** Scrypt ($N = 16,384, r = 8, p = 1, \text{keylen} = 64$ bytes).
- **Salt Generation:** 16 bytes of cryptographically secure pseudo-random bytes (`crypto.randomBytes(16)`).
- **Format:** `scrypt$16384$8$1$<salt_hex>$<key_hex>`.
- **Constant-Time Verification:** Hash matching uses `crypto.timingSafeEqual` to eliminate timing side-channel attacks.
- **Complexity Enforced:** Minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 digit.

### 5.3 Session Lifecycle & State Management
- **Creation:** Upon successful registration or login, an unguessable 256-bit random session token is generated (`crypto.randomBytes(32).toString('hex')`).
- **Persistence:** Stored in the SQLite `sessions` table (`id`, `user_id`, `created_at`, `expires_at`, `last_active_at`).
- **Rotation:** Sessions are regenerated on login to eliminate session fixation vulnerabilities.
- **Expiration Policy:** Normal sessions expire after 24 hours of inactivity. Sessions with "Remember Me" enabled persist for 30 days.
- **Revocation:** Logout immediately purges the session record from SQLite and commands the client browser to expire the `aegis_session` cookie.

### 5.4 Database Schema Updates
```mermaid
erDiagram
    users ||--o{ sessions : "owns"
    users ||--o| profiles : "has"
    users ||--o{ tasks : "creates"
    users ||--o{ memories : "stores"
    users ||--o{ conversations : "participates"
    users ||--o{ devices : "pairs"
    users ||--o{ user_permissions : "granted"
    users ||--o{ audit_logs : "triggers"

    users {
        TEXT id PK
        TEXT username UK
        TEXT email UK
        TEXT password_hash
        TEXT role
        TEXT status
        DATETIME created_at
        DATETIME updated_at
    }

    sessions {
        TEXT id PK
        TEXT user_id FK
        DATETIME expires_at
        DATETIME created_at
        DATETIME last_active_at
    }
```
