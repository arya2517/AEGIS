@echo off
title AEGIS Private Production Workstation Server
echo ====================================================
echo       AEGIS Private Production Workstation Launcher
echo ====================================================

:: Set production environment
set "NODE_ENV=production"
set "PORT=3000"
set "HOST=127.0.0.1"

:: Check for node in PATH, otherwise use Antigravity bundled node
set "NODE_BIN=node"
where node >nul 2>&1
if %errorlevel% neq 0 (
    set "NODE_BIN=%APPDATA%\Antigravity\bin\agy-node.cmd"
)

:: Verify frontend build exists, compile if missing
if not exist "D:\AEGIS\frontend\dist\index.html" (
    echo [1/2] Compiling frontend distribution ^(vite build^)...
    cd /d D:\AEGIS\frontend
    call "%NODE_BIN%" node_modules\vite\bin\vite.js build
    cd /d D:\AEGIS
) else (
    echo [1/2] Verified frontend distribution exists.
)

echo [2/2] Launching Private Production Server on http://127.0.0.1:3000...
echo Single-origin serving: Frontend + API on Port 3000
echo.

:: Open browser after 2 second delay in background
start /b cmd /c "ping 127.0.0.1 -n 3 >nul && start http://127.0.0.1:3000"

:: Launch supervised production runner via PowerShell
powershell -ExecutionPolicy Bypass -File "D:\AEGIS\scripts\supervise-private.ps1"

pause
