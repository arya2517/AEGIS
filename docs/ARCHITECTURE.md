# AEGIS Architecture

## Summary

AEGIS is a local layered monolith. The browser UI and Express API run as separate development servers. Express owns authentication, authorization, application logic, provider calls, and SQLite persistence. The browser never receives provider secrets.

## Components

    Browser
      React 19 + React Router
      UI pages, local voice enrollment and browser speech APIs
      JSON API client with cookie credentials
             |
             | HTTP /api/v1
             v
    Vite 8 development server :5173
      SPA history fallback
      /api proxy -> http://localhost:3000
             |
             v
    Express 5 API :3000 (127.0.0.1 by default)
      Host validation, Helmet, CORS, body limits, request IDs, rate limiter
      Authentication / CSRF / authorization
      Routes -> controllers -> domain services
      AI service -> mock, Gemini, OpenAI, or Ollama adapters
             |
             v
    sql.js (SQLite in process)
      users, profiles, sessions, conversations, messages, tasks, memories,
      permissions, devices, health records, workflow events, settings, audit logs
      writes exported to a local SQLite file

In private production mode, the backend serves frontend/dist and the SPA fallback from the same loopback origin. scripts/supervise-private.ps1 supervises the server process.

## Frontend

frontend/src/main.jsx mounts the React app. frontend/src/App.jsx composes public login/register routes and authenticated feature routes defined in frontend/src/routeConfig.js. Pages use frontend/src/api modules, hooks, and shared components. The client sends credentials with requests and dispatches an unauthorized event on 401 so protected UI can return to login.

Voice enrollment and speaker comparison run in the browser. Voice profile data is stored in browser local storage and is not encrypted by AEGIS. Speech recognition and synthesis availability depends on browser APIs. The browser may use a browser-vendor service for speech recognition.

## Backend

backend/src/server.js is the listener and graceful shutdown entry point; backend/src/app.js wires middleware, routes, and optional production static assets. Resource routes call controllers, which validate inputs and delegate to services. Account-owned records derive user identity from the validated server session or configured master API key; client-supplied user_id fields are stripped.

The auth middleware protects API routes by default. Login, registration, and Google OAuth start/callback are public. Loopback health/status probes are allowed without a session only when AEGIS_API_KEY is not set. Other API calls need a valid session cookie or configured API key. Settings writes require the admin or owner role.

## Request and data flow

1. The browser sends JSON to /api/v1 with the HttpOnly session cookie. During development, Vite forwards the request to Express.
2. Express assigns a request ID, applies request-size and rate controls, and applies authentication, CSRF, and role checks.
3. Controllers validate required fields and call domain services. Services scope user data to the authenticated user.
4. Chat and vision may call the selected AI adapter. Tool calls pass through the backend tool orchestrator and registered skill handlers.
5. Database helpers execute parameterized SQLite statements. Writes export the sql.js database to the configured file.
6. Express returns a JSON envelope with success, data or error, and request_id.

## Persistence and external boundaries

- Default database: repository-root database/aegis.sqlite. DB_PATH overrides it; use an absolute path because relative values depend on process working directory.
- The database file is plain SQLite, not encrypted by AEGIS.
- Mock provider is deterministic and offline. Gemini and OpenAI send request content to their cloud APIs. Ollama uses a separate local service.
- Google OAuth sends the sign-in flow to Google when configured.
- RAR analysis uses WinRAR on the backend host, limits archive size and extracted text, and reads text/code entries only.
- Device discovery is simulated and does not discover or control physical hardware.
- Health integration data is seeded/simulated; no wearable sync adapter is implemented.
- Workflow events are recorded through API calls. There is no desktop-wide activity collector.
- Voice model assets can be downloaded by the browser from Hugging Face; voice recordings are handled in the browser.

## Key source locations

| Area | Files |
| --- | --- |
| App startup and API wiring | backend/src/server.js, backend/src/app.js, backend/src/routes/index.js |
| Authentication and sessions | backend/src/middleware/auth.js, backend/src/services/session.service.js |
| AI providers and orchestration | backend/src/services/ai.service.js, backend/src/services/providers, backend/src/services/toolOrchestrator.service.js |
| Database | backend/src/database/connection.js, backend/src/database/helpers.js, database/schema.sql |
| Frontend routes and API | frontend/src/App.jsx, frontend/src/routeConfig.js, frontend/src/api |
