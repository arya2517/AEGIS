# AEGIS Security & Privacy Review

**Version:** 1.0.0 (Release Candidate — Post-Remediation)  
**Classification:** Internal Engineering Security Assessment  
**Auditor:** Principal Cybersecurity & Systems Architecture Review  
**Audit Date:** October 26, 2026  
**Status:** 🟢 **Hardened & Verified (128/128 Automated Tests Passing)**

---

## 1. Threat Model & Attack Surface

As a local-first personal AI assistant, AEGIS processes conversational data, computer vision images, productivity telemetry, health data, and local IoT device commands. The primary threat vectors analyzed include:

1. **Injection Attacks:** SQL injection in database queries, code injection via `eval()` in math/tools, and command injection via OS subshells.
2. **Broken Object Level Authorization (BOLA) & Cross-User Data Access:** Accessing another user's conversations, tasks, memories, or device commands by tampering with `user_id` or resource IDs.
3. **Network Exposure:** Unintentional exposure of unauthenticated API endpoints to local Wi-Fi or LAN networks.
4. **Data Exposure:** Leaking API keys (Gemini, OpenAI), personal memory records, or internal stack traces to the frontend or public logs.
5. **Privilege Escalation & Unauthorized Device Control:** Malicious or unvetted scripts triggering smart home actions or consequential commands (e.g. restart, reset) without user confirmation.
6. **Denial of Service (DoS):** Request flooding, oversized payload crashes, or infinite async event loop blocking.
7. **Privacy Breaches:** Silent surveillance via camera or unauthorized speech data transmission.
8. **Authentication Timing Attacks:** Probing secret API keys via response timing variations.

---

## 2. Implemented Security Controls & Remediations

### 2.1 Single-Tenant Authorization & BOLA Mitigation
- **Status:** 🟢 **Remediated & Verified**
- **Implementation:**
  - **Server-Side Identity Derivation:** User identity (`req.user = { id: ... }`) is strictly derived from verified server sessions or authentication tokens, never accepted from client query or body parameters.
  - **Parameter Tampering Defense:** `backend/src/middleware/auth.js` actively deletes incoming `req.body.user_id` and `req.query.user_id` in `_sanitizeClientUserId(req)`.
  - **Resource Ownership Scoping:** All database queries across all 8 core services (`task`, `conversation`, `chat`, `memory`, `devices`, `permissions`, `healthData`, `workflow`) enforce user isolation via `WHERE user_id = ?`.
  - Attempts to access, modify, or delete another user's resources return `404 Not Found` or empty results.
- **Verification:** 7 regression tests added to `tests/security.test.js` validating cross-user task, conversation, and memory isolation.

### 2.2 Network Binding & Default Loopback Isolation
- **Status:** 🟢 **Remediated & Verified**
- **Implementation:**
  - `backend/src/server.js`: Changed default `HOST` from `0.0.0.0` to `127.0.0.1` (loopback only).
  - `backend/src/middleware/auth.js`: Added `isLoopback(req)` check. When `AEGIS_API_KEY` is not set in `.env`, any incoming request originating from a non-loopback IP address is rejected with `403 Forbidden` (`code: 'FORBIDDEN'`).
- **Verification:** Tested in `tests/security.test.js` where simulated remote requests without an API key receive HTTP 403.

### 2.3 Subsystem Permissions & Consequential Device Action Confirmation
- **Status:** 🟢 **Remediated & Verified**
- **Implementation:**
  - Subsystem commands in `devices.service.js` enforce that permission must be explicitly `GRANTED` (`if (permState !== PermissionState.GRANTED)`). `REVOKED` or `DENIED` states immediately reject execution.
  - All device payloads return `is_simulated: true, hardware_connected: false` to ensure simulated endpoints cannot be mistaken for physical hardware.
  - Consequential device commands (`restart`, `reboot`, `reset`, `factory_reset`, `firmware_update`) strictly require explicit user confirmation (`params.confirmed: true`). If unconfirmed, the request is blocked with an error.
- **Verification:** Verified with automated tests in `tests/devices.test.js` and `tests/security.test.js`.

### 2.4 AST Arithmetic Sandboxing & Zero `eval()` Execution
- **Status:** 🟢 **Remediated & Verified**
- **Implementation:** The calculator skill (`skills.service.js`) uses an AST recursive-descent parser (`_evaluateMath`). Dynamic code compilation via `eval()` or `new Function()` is eliminated entirely.
- **Grammar Supported:**
  - Arithmetic operators: `+`, `-`, `*`, `/`, `%`
  - Exponentiation: `^` (right-associative)
  - Unary positive and negative signs
  - Nested parentheses: `(`, `)`
  - Explicit checks for division/modulo by zero and non-finite outputs.
- **Verification:** Tested in `tests/skills.test.js` with zero regressions.

### 2.5 Secrets Protection & Credential Isolation
- **Status:** 🟢 **Remediated & Verified**
- **Implementation:**
  - All AI provider secrets (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `AEGIS_API_KEY`) reside exclusively in `backend/.env`.
  - Frontend client bundle (`vite build`) has zero references to provider API keys.
  - Audit logging explicitly strips credentials and prompt tokens from metadata payloads.
  - `.gitignore` excludes `.env`, `*.sqlite`, `*.log`, and `dist/`.
  - Fail-fast validation on Gemini API keys ensures invalid credentials are rejected in <200ms without retrying remaining models or logging key data.

### 2.6 Timing-Safe Authentication
- **Status:** 🟢 **Remediated & Verified**
- **Implementation:** `backend/src/middleware/auth.js` uses `crypto.timingSafeEqual` with constant-time dummy comparisons when buffer lengths differ, preventing timing attack side channels against `AEGIS_API_KEY`.
- **Verification:** Verified in `tests/security.test.js` with dedicated authentication tests.

### 2.7 HTTP Defense & Header Hardening
- **Status:** 🟢 **Remediated & Verified**
- **Implementation:**
  - **Helmet:** Enables standard HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy`).
  - **CORS:** Restricts cross-origin requests strictly to `process.env.CORS_ORIGIN || 'http://localhost:5173'`.
  - **Rate Limiting:** `express-rate-limit` enforces 100 requests per 15-minute sliding window per IP.
  - **Error Masking:** `errorHandler.js` suppresses internal stack traces whenever `NODE_ENV === 'production'`.
  - **Payload Limits:** Bounded to `10mb` for multimodal vision images; rejects oversized payloads with 413 error.

### 2.8 Speech Recognition & Privacy Notice
- **Status:** 🟢 **Documented & Handled**
- **Implementation:**
  - Web Speech API (`webkitSpeechRecognition`) is supported in Chromium-based browsers (Chrome/Edge).
  - Privacy browsers like Brave block Google's speech recognition network requests by default. The hook `useVoice.js` detects this condition (`network` error) and provides an honest user prompt rather than failing silently.
  - All transcription data sent via browser Web Speech API is handled per the browser vendor's privacy policy. Offline zero-cloud transcription requires integrating an on-device engine (e.g. Whisper.cpp).

---

## 3. Residual Risks & Production Recommendations

| Risk Item | Current State | Remediation Needed for Public Internet Deployment |
| :--- | :--- | :--- |
| **Public Multi-User Tokens** | Master key & scoped test tokens | Deploy asymmetric JWT or Redis session cookies with refresh tokens |
| **Database Encryption** | Plaintext SQLite on filesystem | Implement SQLCipher encryption at rest for `aegis.sqlite` |
| **TLS / In-Transit Encryption** | HTTP on `127.0.0.1` | Terminate TLS 1.3 via reverse proxy (Nginx, Caddy, or Cloudflare) |
| **Physical IoT Drivers** | Simulated network endpoints | Integrate physical IoT controller bridges (Matter / Zigbee / Home Assistant) |
| **Query-String Key Support** | Fallback `?api_key=` in `auth.js` | Disallow query string API keys in production to prevent proxy log leaks |


---

### 2.6 Multi-User Session Authentication & Password Cryptography
- **Status:** 🟢 **Implemented & Verified (159/159 Automated Tests Passing)**
- **Implementation:**
  - **Scrypt Password Storage:** Passwords hashed with Scrypt ($N = 16,384, r = 8, p = 1, \text{keylen} = 64$ bytes) and a 16-byte random salt. Format: `scrypt$16384$8$1$<salt>$<hash>`. No passwords stored in plaintext.
  - **Timing-Safe Verifications:** Password checks use constant-time `crypto.timingSafeEqual`.
  - **HttpOnly Cookies:** Authentication cookies (`aegis_session`) marked `HttpOnly; SameSite=Lax; Path=/` (and `Secure` in production). JavaScript cannot read the session cookie, eliminating XSS token theft.
  - **Session Fixation Prevention:** Session IDs are regenerated upon successful authentication.
  - **Auth Rate Limiting:** Login and registration endpoints are protected with an aggressive rate limiter (20 attempts per 15 minutes) to defeat automated credential stuffing and brute force attacks.
  - **CSRF Defense:** State-changing requests from cookies validate the `Origin` header against permitted origins, blocking cross-origin CSRF attacks.
  - **Legacy Account Preservation:** Existing `default-user` data was upgraded to Scrypt hashing and remains protected from new signups. Foreign keys and database integrity preserved.

### 2.7 Multi-User Critical Security Remediations (SEC-01 through SEC-13)
- **SEC-01: Hardcoded Administrator Password Removal (FIXED):**
  - Completely eliminated `Admin123!` fallback from `backend/src/database/migration.js`.
  - If `AEGIS_ADMIN_PASSWORD` is unconfigured in `.env`, a one-time random 32-character hexadecimal passkey is generated and hashed with Scrypt. Existing upgraded owner accounts are never overwritten.
- **SEC-02: Permission Isolation Across Users (FIXED):**
  - Removed singleton in-memory map fallback from `backend/src/permissions/permission.service.js`.
  - Permissions are strictly queried and persisted per `userId` in SQLite. Unconfigured permissions strictly default to `DENIED` with zero cross-user grant leakage.
- **SEC-03: System Settings Role-Based Authorization (FIXED):**
  - In `backend/src/controllers/settings.controller.js`, mutating system settings (`PUT /api/v1/settings`) enforces `req.user.role === 'admin' || req.user.role === 'owner'`.
  - Ordinary users attempting modifications receive `HTTP 403 FORBIDDEN`.
- **SEC-04: Workflow Telemetry User Scoping (FIXED):**
  - Removed global process-wide `this.currentSession` from `backend/src/services/workflow.service.js`.
  - Telemetry and active status query recent events filtered strictly by `WHERE user_id = ?`.
- **SEC-05: Session Storage Verifier & Hashed Secret (FIXED):**
  - In `backend/src/services/session.service.js`, sessions are issued in the format `${lookupId}.${secret}` (16-byte random hex lookup ID + 32-byte random hex secret).
  - SQLite persists only `sessions.id = lookupId` and `sessions.secret_hash = SHA256(secret)`. The public lookup ID alone cannot authenticate; verification requires constant-time `crypto.timingSafeEqual`.
- **SEC-06: Strict CSRF Protection (FIXED):**
  - In `backend/src/middleware/auth.js`, state-changing mutations (`POST`, `PUT`, `DELETE`, `PATCH`) validate incoming `Origin` and `Referer` against an exact allowlist.
  - Untrusted or malformed origins are rejected with `HTTP 403 CSRF_BLOCKED`. Missing origin/referer headers on state-changing requests without custom header are blocked.
- **SEC-07: Server-Enforced Idle Expiry (FIXED):**
  - Added a configurable 60-minute idle timeout in `session.service.js`.
  - Inactive sessions exceeding the idle threshold are rejected and immediately purged from SQLite.
- **SEC-08: Database Protection at Rest (DOCUMENTED):**
  - Documented that local SQLite database is unencrypted at rest by default.
  - Provided deployment guidance for BitLocker (Windows), LUKS (Linux), and FileVault (macOS), with file system permission restrictions (`icacls` / `chmod 700`).
- **SEC-09: Credential-Free Audit Logging (FIXED):**
  - Hardened `backend/src/services/user.service.js` failed-login logging to omit raw attempted credentials, usernames, or passwords from audit log metadata.
- **SEC-10: Frontend 401 Session Expiration Interceptor (FIXED):**
  - Added global 401 handling in `frontend/src/api/client.js` emitting `aegis:unauthorized` window event on expired sessions (excluding login/register).
  - `frontend/src/context/AuthContext.jsx` catches the event, clears stale user state, and `ProtectedRoute` seamlessly navigates to `/login` without redirect loops.
- **SEC-11: Sensitive-Response Cache Controls (FIXED):**
  - Mounted `Cache-Control: no-store, no-cache, must-revalidate, private` and `Pragma: no-cache` headers across all authenticated and sensitive API endpoints.
- **SEC-12: Duplicate Registration Race Handling (FIXED):**
  - `UserService.register` catches SQLite UNIQUE constraint violations and safely maps them to `HTTP 409 ACCOUNT_EXISTS`, eliminating 500 crashes during concurrent signups.
- **SEC-13: Password Recovery Auditing & Documentation (FIXED):**
  - Hardened `scripts/reset-password.js` with complexity validation, session invalidation, and audit log generation; documented offline recovery requirements.

### 2.8 Automated Security Verification Results

```
PASS tests/security.test.js (20 tests passed)
PASS tests/remediation.test.js (20 tests passed)
PASS tests/auth.test.js (26 tests passed)
PASS tests/password.test.js (3 tests passed)

Total Dedicated Security, Auth & Remediation Tests: 69 / 69 Passed
Total System Automated Tests: 179 / 179 Passed across 18 Test Suites (0 Failures)
Scanned Files for Secrets: 194 files (0 exposed credentials)
```
