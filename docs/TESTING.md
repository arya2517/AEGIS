# AEGIS Testing

## Commands

Use Node.js 20.19+ or 22.12+ and npm. Each package has its own package-lock.json.

Clean installation:

    cd D:\AEGIS\backend
    npm ci
    cd ..\frontend
    npm ci

Backend tests:

    cd D:\AEGIS\backend
    npm test -- --runInBand

Frontend tests and checks:

    cd D:\AEGIS\frontend
    npm test
    npm run lint
    npm run build

## Latest recorded results

The complete backend suite passed 25 Jest suites and 245 tests. Frontend Node tests passed 13 tests across four files. Oxlint and Vite production build passed. The build emits a lazy Transformers runtime chunk of about 578 KB raw and 164 KB gzip; Vite's warning threshold is set to 600 KB.

The two package lockfiles were copied alone into temporary clean directories and installed successfully with npm 10.9.11 via the available pnpm launcher, including after the compatible audit updates. The project uses npm and package-lock.json; pnpm-lock.yaml is not used.

## Coverage

| Area | Coverage |
| --- | --- |
| Startup | Root, health, system status, environment validation, production static serving and direct SPA routes |
| Database | Schema initialization, concurrent initialization, in-memory tests, file persistence |
| Chat and providers | Validation, success/failure, conversation persistence, Gemini/OpenAI/Ollama adapter failure behavior, mock fallback |
| Tasks and memory | CRUD, validation, filtering, search, persistence, user isolation |
| Skills and permissions | Built-in skills, calculator safety, grants/revocation, role enforcement and device confirmation |
| Authentication | Registration, login, session cookies, CSRF, account isolation, Google OAuth state/cancellation/failures |
| Frontend | Route configuration, SPA and proxy smoke test, chat API behavior, voice-profile utilities and malformed embeddings |

## Live verification notes

- Backend npm run dev and npm start scripts, plus frontend npm run dev, were launched through npm 10.9.11 on isolated test ports and health-checked. The regular development servers were also restarted on their documented ports.
- Gemini was configured in the live local environment. Chat returned a response after the first model attempt timed out at 60 seconds and a later attempt succeeded. Cloud-provider behavior is network-dependent.
- Authenticated browser task creation/completion, refresh, backend restart persistence, delete, and memory create/search/soft-delete were exercised. Temporary task and memory content was removed or soft-deleted.
- The browser bridge did not expose a console-log reader, so browser console errors could not be independently audited. The real browser UI loaded and showed Connected after restart.
- Existing backend logs contain historical negative-path test errors and earlier database-save failures. No database-save error was observed after the latest backend restart. A startup advisory is logged when AEGIS_ADMIN_PASSWORD is unset on initial database setup.

## Limitations and findings

- There is no project-installed Playwright/Cypress browser test framework. The Node smoke test exercises a real Vite server, Express app, and API proxy but does not automate browser rendering.
- The private production supervisor was not launched during this check because it binds the already-running local port 3000. Its static-serving and direct SPA routes are covered by backend tests, but supervisor startup itself remains unverified here.
- Google, OpenAI, and Ollama live credentials/services are not used in automated tests.
- Physical device discovery/control, wearable sync, OS-wide workflow collection, and browser console capture are not covered by automated tests.
- Compatible `npm audit fix` updates were applied to both lockfiles. Frontend now reports zero advisories. Backend retains two moderate minimatch advisories in nodemon's dependency tree; npm's suggested force fix downgrades nodemon and was not applied.
- Password reset CLI tests cover password hashing, session invalidation, audit logging, generated/custom passwords, and unknown-user rejection. Legacy migration CLI tests confirm transferred records, actual row counts, and ownership reassignment.
