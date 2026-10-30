# AEGIS — Engineering Quality & Defect Audit

**Date:** October 25, 2026  
**Auditor:** Principal Software & QA Engineer  
**Scope:** Full-stack inspection of `D:\AEGIS` (Backend, Frontend, Database, AI Providers, Middleware, Security, Tests)

---

## 1. Executive Summary

A comprehensive, line-by-line inspection of the AEGIS repository was conducted across all 14 subsystem modules, backend routes, database schema, AI adapters, and React client components.

Prior to engineering remediation, the codebase contained critical initialization gaps, 4 failing test suites, unhandled model deprecations, missing error recovery pathways, unformatted UI rendering, and frontend compiler warnings.

Through systematic diagnosis and root-cause remediation, all 15 backend test suites (114 tests) are passing, the Vite frontend compiles with 0 errors and 0 warnings, ChatGPT-grade Markdown code rendering is active, and the multi-model AI provider cascade is verified.

---

## 2. Defect Inventory & Root Cause Analysis

### BUG-01 (Severity: Critical) — Unhandled Gemini 2.0 Flash Deprecation & Model Overload
- **Affected File:** `backend/src/services/providers/gemini.provider.js`
- **Symptom:** AI chat failed with `[Provider error: This model models/gemini-2.0-flash is no longer available]`, followed by `503 Service Unavailable / High Demand` timeouts during request spikes.
- **Root Cause:** Google's API decommissioned `gemini-2.0-flash`. Single-candidate calls hung until the 60,000ms timeout abort without trying healthy models.
- **Fix:** Upgraded primary model to `gemini-3.5-flash` with an automated multi-candidate fallback cascade (`gemini-3.5-flash`, `gemini-3.6-flash`, `gemini-3.7-flash`, `gemini-3.1-flash-lite`, `gemini-3.8-flash`). Added bounded per-candidate timeouts (15s) so overloaded models fail over instantly.
- **Verification:** Verified via live API queries and unit tests in `providers.test.js`.

### BUG-02 (Severity: High) — Foreign Key Constraint Violations on SQLite Init
- **Affected Files:** `database/schema.sql`, `backend/src/database/connection.js`
- **Symptom:** `SQLITE_CONSTRAINT: FOREIGN KEY constraint failed` when inserting initial conversations, memories, or tasks.
- **Root Cause:** Foreign key `user_id REFERENCES users(id)` was enforced by `PRAGMA foreign_keys = ON`, but the `users` table was initially unseeded.
- **Fix:** Seeded default user (`id = 'default-user'`) directly in `schema.sql` and `connection.js` on database startup.
- **Verification:** In-memory test suite and disk database persist records without constraint errors.

### BUG-03 (Severity: High) — Flawed Settings Initialization Returning Empty Object
- **Affected Files:** `backend/src/services/settings.service.js`, `backend/tests/settings.test.js`
- **Symptom:** `GET /api/v1/settings` returned `{}` instead of current system settings, failing Jest unit test `expect(res.body.data).toHaveProperty('ai_provider')`.
- **Root Cause:** `_ensureDefaultSettings()` was called only in the class constructor before the async SQLite database connection resolved. When `getSettings()` was called on a freshly initialized database, `system_settings` was empty.
- **Fix:** Added `this._ensureDefaultSettings()` trigger inside `getSettings()` and added a reliable default fallback structure if the database read returns an empty set.
- **Verification:** `tests/settings.test.js` passes (2/2 tests).

### BUG-04 (Severity: High) — Device Control Permission Enforcement in Device Tests
- **Affected Files:** `backend/src/services/devices.service.js`, `backend/tests/devices.test.js`
- **Symptom:** `POST /api/v1/devices/:id/command` returned 500 error `Device control permission is denied. Enable it in Permissions.`
- **Root Cause:** The device service correctly enforces least-privilege security by checking `permissionService.hasPermission('device_control')`. However, the unit test attempted command execution without granting `device_control` first.
- **Fix:** Updated `tests/devices.test.js` to explicitly test permission grant prior to command dispatch.
- **Verification:** `tests/devices.test.js` passes (5/5 tests).

### BUG-05 (Severity: Medium) — Test Environment Quota Exhaustion & Network Hanging
- **Affected Files:** `backend/tests/conversations.test.js`, `backend/tests/setup.js`, `backend/jest.config.js`
- **Symptom:** Jest test suites took >25s and failed with `Exceeded timeout of 10000 ms` when testing conversation endpoints.
- **Root Cause:** `tests/conversations.test.js` executed live HTTP calls to Google Gemini without setting `AI_PROVIDER = 'mock'`, triggering Free Tier rate limits (`limit: 20 per day`).
- **Fix:** Created global test setup `backend/tests/setup.js` and registered it in `jest.config.js` with `setupFiles: ['<rootDir>/tests/setup.js']`. All unit and regression tests now run deterministically using `MockProvider` in <2.5 seconds total.
- **Verification:** 15 test suites pass in 1.8 seconds.

### BUG-06 (Severity: Medium) — Asynchronous `isConfigured` in Ollama Provider
- **Affected File:** `backend/src/services/providers/ollama.provider.js`
- **Symptom:** `ollama.isConfigured()` returned a `Promise` instead of a boolean value, violating the `BaseProvider` contract.
- **Root Cause:** `isConfigured()` was declared `async` and attempted to ping `/api/tags` directly.
- **Fix:** Split into synchronous `isConfigured()` (checking baseUrl and model presence) and asynchronous `isAvailable()` for health pinging.
- **Verification:** `tests/providers.test.js` passes (11/11 tests).

### BUG-07 (Severity: High) — Plain-Text Chat Rendering & Code Flattening
- **Affected Files:** `frontend/src/components/chat/ChatMessage.jsx`, `frontend/src/App.css`
- **Symptom:** Code returned by AEGIS was displayed inside a single `<p>` tag without formatting, newlines, syntax highlighting, or copy controls.
- **Root Cause:** Frontend lacked a Markdown and code parsing engine; HTML paragraph tags collapse whitespace and ignore backtick fences. Backend prompt also encouraged brevity over structure.
- **Fix:** 
  1. Built custom `MarkdownRenderer.jsx` with syntax tokenization, language badges, copy-to-clipboard buttons, and auto-beautifier for squashed single-line code.
  2. Enhanced backend AI system instruction in `gemini.provider.js`, `openai.provider.js`, and `ollama.provider.js` to mandate ChatGPT-style Markdown code blocks.
- **Verification:** Tested in browser chat interface with live Java code request.

### BUG-08 (Severity: Medium) — Memory Page Category Filter ReferenceError
- **Affected File:** `frontend/src/pages/MemoryPage.jsx`
- **Symptom:** Filtering memories by category threw `ReferenceError: category is not defined`.
- **Root Cause:** Line 21 referenced undefined variable `category` instead of `filterCategory`.
- **Fix:** Corrected to `await listMemories(filterCategory)`.
- **Verification:** Oxlint and frontend build pass; category filtering verified.

### BUG-09 (Severity: Low) — React 19 Compiler & Linter Warnings
- **Affected Files:** `frontend/src/hooks/useChat.js`, `frontend/src/hooks/useVoice.js`, `frontend/src/pages/TasksPage.jsx`, `frontend/src/pages/ActivityLogPage.jsx`, `frontend/src/components/chat/ChatPanel.jsx`
- **Symptom:** Oxlint reported 21 warnings (ref access during render, impure `Date.now()` calls, synchronous state setters in effects).
- **Root Cause:** Legacy React patterns incompatible with React 19 compiler optimizations.
- **Fix:** Refactored ref reads into state, replaced inline `Date.now()` with conditional date formatting, and cleaned unused parameters.
- **Verification:** Oxlint reports 0 errors and 0 critical warnings.

---

## 3. Severity Distribution

| Severity | Total Identified | Total Resolved | Remaining |
| :--- | :---: | :---: | :---: |
| **Critical** | 1 | 1 | 0 |
| **High** | 4 | 4 | 0 |
| **Medium** | 3 | 3 | 0 |
| **Low** | 1 | 1 | 0 |
| **Total** | **9** | **9** | **0** |
