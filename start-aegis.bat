@echo off
title AEGIS Local Development Launcher
echo ============================================
echo   Starting AEGIS in Local Development Mode
echo   (For Private Production, run start-private-production.bat)
echo ============================================

:: Check for node in PATH, otherwise use Antigravity bundled node
set "NODE_BIN=node"
where node >nul 2>&1
if %errorlevel% neq 0 (
    set "NODE_BIN=%APPDATA%\Antigravity\bin\agy-node.cmd"
)

echo [1/2] Starting AEGIS Backend on port 3000...
start "AEGIS Backend (Port 3000)" cmd /k "cd /d D:\AEGIS\backend && "%NODE_BIN%" src\server.js"

echo [2/2] Starting AEGIS Frontend on port 5173...
start "AEGIS Frontend (Port 5173)" cmd /k "cd /d D:\AEGIS\frontend && "%NODE_BIN%" node_modules\vite\bin\vite.js"

echo Waiting for services to initialize...
timeout /t 3 /nobreak >nul

echo Opening AEGIS Web Dashboard in browser...
start http://localhost:5173
echo.
echo AEGIS is running!
echo Frontend UI: http://localhost:5173
echo Backend API: http://localhost:3000
