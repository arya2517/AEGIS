# AEGIS

AEGIS is a local-first personal assistant with a React web interface, an Express API, and a local SQLite database. It can use a mock provider for offline development or connect to Gemini, OpenAI, or a local Ollama service.

AEGIS is a local workstation project. The private production launcher binds to loopback; it is not a public hosting or multi-tenant deployment recipe.

## Features

| Area | Implemented behavior |
| --- | --- |
| Chat | Authenticated conversations, persistent message history, provider adapters, and tool calling |
| Tasks and memory | User-scoped create, read, update, search, completion, and delete operations |
| Sign-in | Local username/email and password sessions; optional Google OAuth |
| Voice | Browser speech input/output and local speaker similarity checks; voice enrollment is browser-local |
| Vision and files | Image analysis and OCR through the selected provider; RAR text extraction when WinRAR is installed |
| Skills | Time, system information, and a safe arithmetic calculator |
| Settings and permissions | Provider selection and user-scoped permission records; system settings changes require admin/owner |
| Devices, health, workflow | Local API and UI surfaces; device discovery and health source data are simulated, and workflow events are submitted to the API rather than collected by an OS agent |

Cloud AI providers receive the prompts and images sent to them. Browser speech recognition may use the browser vendor's speech service. See docs/SECURITY_REVIEW.md before sending private data.

## Requirements

- Windows 10/11, macOS, or Linux.
- Node.js 20.19+ or 22.12+ (Vite 8 requirement; Node 22 LTS or 24 recommended).
- npm 9+; both package-lock.json files use lockfile version 3.
- WinRAR is optional and only needed for server-side RAR text extraction.

## Install

From PowerShell on Windows:

    git clone https://github.com/arya2517/AEGIS.git D:\AEGIS
    cd D:\AEGIS
    if (-not (Test-Path backend\.env)) { Copy-Item .env.example backend\.env }

Do not overwrite an existing backend/.env. Before the first database initialization, set AEGIS_ADMIN_PASSWORD to a strong unique passphrase in backend/.env. If omitted, migration creates a random passkey which is not printed. To recover an account later, run `node scripts/reset-password.js <username_or_email>` from the project root; it generates and prints a one-time password. To provide your own password without putting it in shell history or the process argument list, set `AEGIS_RESET_PASSWORD` in the environment first.

Install the exact dependencies recorded by each lockfile:

    cd D:\AEGIS\backend
    npm ci
    cd ..\frontend
    npm ci

## Start development

Open two terminals from the project root.

Backend terminal:

    cd D:\AEGIS\backend
    npm run dev

Frontend terminal:

    cd D:\AEGIS\frontend
    npm run dev

Open http://localhost:5173. Vite proxies /api requests to the backend on port 3000. Register an account at /register or sign in at /login.

Check service health from PowerShell:

    Invoke-RestMethod http://127.0.0.1:3000/api/v1/health
    Invoke-RestMethod http://127.0.0.1:3000/api/v1/system/status

Press Ctrl+C in each terminal to stop the servers. For a backend without file watching, use npm start instead of npm run dev.

## AI provider configuration

The safe default is AI_PROVIDER=mock. It runs without cloud credentials but returns mock answers. To use Gemini, OpenAI, or Ollama, set AI_PROVIDER and its matching settings in backend/.env. Keep all keys in that file; never add them to frontend/.env or source code.

- Gemini: GEMINI_API_KEY and optionally GEMINI_MODEL.
- OpenAI: OPENAI_API_KEY and optionally OPENAI_MODEL or OPENAI_BASE_URL.
- Ollama: start Ollama separately and set OLLAMA_BASE_URL and OLLAMA_MODEL.

Provider requests can take a while when a model is unavailable; Gemini tries configured and fallback model names before returning a fallback response.

## Private production mode on Windows

From the repository root:

    .\scripts\start.ps1 -Production

This builds frontend/dist when needed and launches the supervised backend bound to 127.0.0.1:3000. It serves the compiled UI and API from one origin. Do not expose it to the public internet without a separate deployment security review, TLS, and appropriate access controls.

## Tests and quality checks

    cd D:\AEGIS\backend
    npm test -- --runInBand

    cd D:\AEGIS\frontend
    npm test
    npm run lint
    npm run build

See docs/TESTING.md for executed results and limits. See docs/API.md for the route catalog, docs/SETUP.md for clean installation, and docs/SECURITY_REVIEW.md for current risks.
