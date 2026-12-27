# AEGIS Setup

## Prerequisites

- Windows 10/11, macOS, or Linux.
- Node.js 20.19+ or 22.12+; Vite 8 requires one of these supported ranges.
- npm 9+ (npm 10 recommended). Backend and frontend each have a version 3 package-lock.json.
- WinRAR is optional, only for RAR analysis.

## Clean install on Windows

Open PowerShell in the cloned project folder. Replace D:\AEGIS if you used another folder.

    cd D:\AEGIS
    if (-not (Test-Path backend\.env)) { Copy-Item .env.example backend\.env }

If backend/.env already exists, keep it and edit it rather than replacing it. Set a strong unique AEGIS_ADMIN_PASSWORD before the first database initialization. On a fresh database, leaving it unset generates a random owner passkey that is not printed.

Install from both committed npm lockfiles:

    cd D:\AEGIS\backend
    npm ci

    cd D:\AEGIS\frontend
    npm ci

No root-level package.json is used. npm ci was verified against temporary copies of both manifests and lockfiles with npm 10.9.11.

## Configure

The root .env.example is the canonical backend template. Copy it to backend/.env. The default AI provider is mock, which needs no key and returns placeholder responses.

For a real provider, edit backend/.env:

- Gemini: AI_PROVIDER=gemini and GEMINI_API_KEY.
- OpenAI: AI_PROVIDER=openai and OPENAI_API_KEY.
- Ollama: AI_PROVIDER=ollama, then run Ollama separately and configure OLLAMA_BASE_URL and OLLAMA_MODEL.

Optional Google sign-in requires GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI. The redirect URL registered at Google must exactly equal the configured value, normally http://localhost:3000/api/v1/auth/google/callback.

The database defaults to database/aegis.sqlite under the repository root. Set DB_PATH only when you want another location, and prefer an absolute path. Avoid storing a live database under a synchronized or public folder.

Development defaults: backend 127.0.0.1:3000; Vite frontend localhost:5173. Vite proxies /api to port 3000. Normally no frontend .env file is needed. If setting VITE_API_URL, put it in frontend/.env, not backend/.env.

## Start in development

Use two PowerShell windows from D:\AEGIS.

Backend:

    cd D:\AEGIS\backend
    npm run dev

Frontend:

    cd D:\AEGIS\frontend
    npm run dev

Open http://localhost:5173. Stop each process with Ctrl+C. The backend package also provides npm start for a non-watching server. The frontend package provides npm run build and npm run preview.

The repository launcher starts both development processes:

    cd D:\AEGIS
    .\scripts\start.ps1

The launcher opens the browser. On Windows, start-aegis.bat is also provided.

## Verify

    Invoke-RestMethod http://127.0.0.1:3000/api/v1/health
    Invoke-RestMethod http://127.0.0.1:3000/api/v1/system/status

Health probes are loopback-accessible without login when no AEGIS_API_KEY is configured. Normal feature routes require sign-in.

## Private production mode

From PowerShell:

    cd D:\AEGIS
    .\scripts\start.ps1 -Production

The supervisor builds the frontend if frontend/dist/index.html is missing and runs one backend process serving the compiled UI and API at http://127.0.0.1:3000. This mode remains loopback-bound. It is not a public deployment setup.

Check the deployment with:

    node scripts/health-check.js

## Troubleshooting

- npm is not recognized: install Node.js from nodejs.org and reopen the terminal; verify node --version and npm --version.
- EADDRINUSE on 3000 or 5173: stop the existing AEGIS process or change backend PORT and the Vite port/proxy together.
- First owner password was not set: set AEGIS_ADMIN_PASSWORD before initial database setup. If the owner later needs a reset, run `node scripts/reset-password.js admin` from the project root. The command revokes active sessions and prints a generated password once. For a custom password, set AEGIS_RESET_PASSWORD in the environment first; do not pass the password as a command-line argument.
- Google login returns not_configured: set both client ID and client secret and confirm the callback URL exactly.
- Gemini is slow or rate-limited: AEGIS tries model fallbacks; provider retries may make responses slower. Check backend/logs/aegis.log and system status.
- RAR text analysis unavailable: install WinRAR on the backend host. Only supported readable text/code entries are extracted.
