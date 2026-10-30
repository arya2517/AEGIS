# AEGIS Setup & Installation Guide

**Version:** 1.0.0 (Release Candidate)  
**Operating Systems:** Windows 10/11, macOS, Linux

---

## 1. Prerequisites

- **Node.js:** v18.0.0 or later (v20+ recommended).
  *Note for Antigravity environment:* AEGIS includes auto-detection for the bundled Node.js runtime located at `%APPDATA%\Antigravity\bin\agy-node.cmd`.
- **Package Manager:** npm v9+ or pnpm v8+.
- **Disk Space:** ~500 MB (including Node dependencies and local SQLite storage).
- **Web Browser:** Google Chrome, Microsoft Edge, Brave, or Mozilla Firefox.

---

## 2. Local Development Operation

Local development mode uses the Vite dev server with Hot Module Replacement (HMR) for the frontend alongside the Express backend API.

### Starting in Development Mode
Launch using the batch script:
```bat
start-aegis.bat
```
Or via PowerShell:
```powershell
.\scripts\start.ps1
```

This launches:
1. **Backend Server:** `http://127.0.0.1:3000` (Express API)
2. **Frontend Dev Server:** `http://127.0.0.1:5173` (Vite dev server with HMR)
3. Opens browser automatically to `http://localhost:5173`.

### Stopping Development Mode
Press `Ctrl+C` in the respective command windows.

---

## 3. Private Production Workstation Operation

Private production mode eliminates development servers, pre-compiles frontend assets (`frontend/dist`), and serves both the user interface and the API through a single, hardened, loopback-bound Express process with process supervision and automatic crash recovery.

### 3.1 Architecture Overview
- **Single-Origin URL:** `http://127.0.0.1:3000` (serves both UI and `/api/v1/*`).
- **Compiled Assets:** Pre-built with `vite build` to `frontend/dist/`.
- **SPA Routing:** Client-side routes (`/chat`, `/tasks`, `/settings`, `/login`, etc.) are served via Express fallback on page refresh.
- **Process Supervisor:** `scripts/supervise-private.ps1` monitors the server, auto-restarts on unexpected crashes, and limits restarts to 5 per 60 seconds to prevent crash loops.
- **Graceful Shutdown:** Intercepts `Ctrl+C` (SIGINT/SIGTERM), gracefully closes active sockets, and exits cleanly.

### 3.2 Starting in Private Production Mode
Launch using the one-click batch launcher:
```bat
start-private-production.bat
```

Or via PowerShell:
```powershell
.\scripts\start.ps1 -Production
```

The supervisor will:
1. Verify `frontend/dist/index.html` exists (automatically compiling via `vite build` if missing).
2. Set `NODE_ENV=production`, `PORT=3000`, `HOST=127.0.0.1`.
3. Validate all environment variables on boot (logging zero credentials).
4. Launch the supervised backend process and monitor its lifecycle.
5. Open your default web browser to `http://127.0.0.1:3000`.

### 3.3 Stopping and Restarting
- **Safe Stop:** Press `Ctrl+C` in the supervisor console window. The supervisor will signal `SIGINT` to the backend, closing HTTP connections within a 10-second window.
- **Restart:** Simply rerun `start-private-production.bat` or `.\scripts\start.ps1 -Production`.

### 3.4 Read-Only Deployment Health Check
Verify the operational health of frontend assets, backend server, database integrity, and authentication security gate without modifying any data:

```powershell
.\scripts\health-check.ps1
```
Or with Node:
```bash
node scripts/health-check.js
```

This utility performs 5 non-destructive checks:
1. Verifies compiled frontend distribution (`frontend/dist/index.html`).
2. Runs in-memory `PRAGMA integrity_check` on `database/aegis.sqlite`.
3. Probes `GET /api/v1/health` for uptime and service health.
4. Checks subsystem status at `GET /api/v1/system/status`.
5. Verifies authentication gate enforcement (`GET /api/v1/auth/me` returns HTTP 401).

### 3.5 Safe Database Restore Procedure
To restore the live database from a verified backup checkpoint:

> [!CAUTION]
> Restoring a database file while the AEGIS backend is running can corrupt the SQLite database. The restore tool automatically verifies the server is offline before proceeding.

```bash
# 1. Stop AEGIS server if running (Ctrl+C)

# 2. List available verified backups:
node scripts/restore-backup.js

# 3. Restore from a specific checkpoint:
node scripts/restore-backup.js aegis_remediation_checkpoint_20261026_182300.sqlite
```

The restore script:
1. Rejects execution if AEGIS is actively listening on port 3000.
2. Runs `PRAGMA integrity_check` on the backup file before touching live storage.
3. Creates a pre-restore safety copy of the current live database (`database/backups/aegis_pre_restore_safety_<timestamp>.sqlite`).
4. Replaces `database/aegis.sqlite` with the validated backup.
5. Verifies post-restore disk integrity.

### 3.6 Configuring Automatic Startup on Windows Reboot
To configure AEGIS to launch automatically when you log into Windows:

#### Option A: Windows Startup Folder (Recommended for Workstations)
1. Press `Win + R`, type `shell:startup`, and press Enter.
2. Right-click inside the folder, select **New > Shortcut**.
3. Browse to `D:\AEGIS\start-private-production.bat`.
4. Name the shortcut `AEGIS Assistant` and click **Finish**.

#### Option B: Windows Task Scheduler
```powershell
$action = New-ScheduledTaskAction -Execute "D:\AEGIS\start-private-production.bat"
$trigger = New-ScheduledTaskTrigger -AtLogOn
Register-ScheduledTask -Action $action -Trigger $trigger -TaskName "AEGIS-Private-Production" -Description "Starts AEGIS Private Production Supervisor on Logon"
```

---

## 4. Manual Installation & Configuration

### Step 1: Configure Environment Variables

Create the backend environment file from the provided template:

```bash
cd backend
copy .env.example .env    # Windows CMD
# or: cp .env.example .env # PowerShell / Linux / macOS
```

Edit `backend/.env` to configure your preferred settings:

```ini
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
LOG_LEVEL=info

# Active AI Provider: 'gemini', 'openai', 'ollama', or 'mock'
AI_PROVIDER=gemini
AI_TIMEOUT_MS=60000

# Google Gemini Configuration
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash

# OpenAI Configuration (Optional)
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini

# Ollama Local LLM Configuration (Optional)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# Database Location
DB_PATH=../database/aegis.sqlite
```

> [!NOTE]
> AEGIS runs 100% offline out-of-the-box in `AI_PROVIDER=mock` mode without requiring any external API keys or credit cards.

### Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 3: Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

### Step 4: Start Backend Server

```bash
cd ../backend
node src/server.js
# Or with nodemon: npm run dev
```

The backend server initializes SQLite at `database/aegis.sqlite` automatically and listens on `http://127.0.0.1:3000` (loopback only).

### Step 5: Start Frontend Server

In a new terminal window:

```bash
cd frontend
npm run dev
```

Access the application in your browser at `http://localhost:5173`.

---

## 4. Docker Deployment

AEGIS provides multi-stage container orchestration via Docker Compose:

```bash
cd docker
docker-compose up --build
```

- **Frontend:** `http://localhost:5173`
- **Backend:** `http://localhost:3000`
- **Database Volume:** Persisted in `database_data` named volume.

---

## 5. Running Automated Tests

To run the complete 15-suite automated test matrix:

```bash
cd backend
npm test
```

To run integration tests specifically:

```bash
cd backend
node node_modules/jest/bin/jest.js tests/integration.test.js
```

---

## 6. Troubleshooting Common Issues

### Issue: Brave Browser Speech Recognition Fails
- **Symptom:** `Speech recognition network error` when using microphone on Voice or Chat pages.
- **Cause:** Brave shields block Google's Web Speech API cloud endpoints by default for privacy.
- **Solution:** 
  1. Use Text-to-Speech (TTS) which runs 100% locally in Brave.
  2. Or enable Google speech services in `brave://settings/privacy`.
  3. Or access AEGIS via Google Chrome or Microsoft Edge.

### Issue: Port 3000 or 5173 Already in Use
- Change `PORT` in `backend/.env` to an open port (e.g. `3001`).
- Update `VITE_API_URL=http://localhost:3001` in `frontend/.env` or client config.

### Issue: PowerShell Execution Policy Restrictions
- If `.\scripts\start.ps1` is blocked by PowerShell execution policies, run:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  .\scripts\start.ps1
  ```


---

## 7. Operator Account Setup & Multi-User Management

### 7.1 Initial Administrator Account & Provisioning
Upon initial installation or schema migration:
- **Environment Password:** Set `AEGIS_ADMIN_PASSWORD` in `backend/.env` before initial start.
- **Secure Fallback:** If `AEGIS_ADMIN_PASSWORD` is omitted, AEGIS automatically generates a one-time random 32-character hexadecimal passkey and logs a warning with instructions. No hardcoded default credentials (such as `Admin123!`) exist anywhere in the codebase.
- **Web UI Setup:** You may also navigate to `http://localhost:5173/register` to create a new operator account directly in the browser.

### 7.2 Database Security at Rest & Backup Encryption (SEC-08)
- **At-Rest Encryption:** By default, AEGIS persists its SQLite database (`database/aegis.sqlite`) as a standard local SQLite database file unencrypted at the file format level.
- **Operating System Full-Disk Encryption:** For security in multi-user or shared environments, it is strongly recommended to store the AEGIS project on an encrypted volume:
  - **Windows:** Enable **BitLocker Drive Encryption** on the drive containing AEGIS (`D:\` or `%SystemDrive%`).
  - **Linux:** Mount the data directory on a **LUKS** encrypted volume (`dm-crypt`).
  - **macOS:** Enable **FileVault** on the system storage drive.
- **Directory Permissions:** Restrict file access to the AEGIS database and backup directories (`D:\AEGIS\database` and `D:\AEGIS\database\backups`):
  - On Windows: `icacls D:\AEGIS\database /inheritance:r /grant:r "%USERNAME%:(OI)(CI)F"`
  - On Linux/macOS: `chmod 700 D:/AEGIS/database`
- **Database Backups:** Checkpoint backups created before migrations or maintenance are saved in `database/backups/`. Ensure backup archives are transferred to encrypted storage destinations.

### 7.3 Local Terminal Password Reset Utility & Safe Account Recovery (SEC-13)
If you forget your operator passkey or need to rotate credentials without access to the web UI, use the local terminal recovery tool:

```bash
# Syntax: node scripts/reset-password.js <username_or_email> [new_password]
node scripts/reset-password.js admin "MyNewSecurePasskey2026!"
```
This utility:
1. Validates strict password complexity requirements.
2. Hashes the new password using Scrypt ($N=16384, r=8, p=1$) with a fresh 16-byte random salt.
3. Updates SQLite and immediately revokes all active sessions for that account to prevent session hijacking.
4. Records an audit log event (`cli_password_reset`) for traceability.
5. **Security Note:** This tool requires local physical or shell access to the host machine. AEGIS intentionally avoids exposing a public unauthenticated password-reset endpoint over the network without a verified email or SMS recovery provider.

### 7.4 Migrating Legacy Data to a Specific User Account
If you had existing tasks, memories, or conversations under `default-user` and wish to transfer them to your personal operator account:

```bash
# Syntax: node scripts/migrate-legacy-user.js <target_user_id_or_username>
node scripts/migrate-legacy-user.js aryas
```
All tasks, conversations, memories, devices, and permissions will be safely associated with the target user while maintaining referential integrity.
