# ============================================
# AEGIS Startup Script (PowerShell)
# Launches AEGIS in Development or Private Production
# ============================================

param (
    [switch]$Production
)

$root = Split-Path -Parent $PSScriptRoot

if ($Production) {
    & "$root\scripts\supervise-private.ps1"
    exit $LASTEXITCODE
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Starting AEGIS (Local Development)   " -ForegroundColor Cyan
Write-Host "   (Use -Production for Private Prod)   " -ForegroundColor Gray
Write-Host "========================================" -ForegroundColor Cyan

# Check backend environment file
if (-not (Test-Path "$root\backend\.env")) {
    Write-Host "[!] backend\.env not found. Copying .env.example..." -ForegroundColor Yellow
    Copy-Item "$root\.env.example" "$root\backend\.env"
}

# Detect node runtime
$nodeBin = "node"
$hasNpm = (Get-Command npm -ErrorAction SilentlyContinue) -ne $null
$agyNode = "$env:APPDATA\Antigravity\bin\agy-node.cmd"

if (-not $hasNpm -and (Test-Path $agyNode)) {
    Write-Host "[i] Global npm/node not in PATH. Using Antigravity bundled Node runtime..." -ForegroundColor Yellow
    $backendCmd = "/k cd /d `"$root\backend`" && `"$agyNode`" src\server.js"
    $frontendCmd = "/k cd /d `"$root\frontend`" && `"$agyNode`" node_modules\vite\bin\vite.js"
} else {
    $backendCmd = "/k cd /d `"$root\backend`" && npm start"
    $frontendCmd = "/k cd /d `"$root\frontend`" && npm run dev"
}

# Start Backend
Write-Host "`n[1/2] Starting AEGIS Backend on http://localhost:3000..." -ForegroundColor Green
$backendProcess = Start-Process -FilePath "cmd.exe" -ArgumentList $backendCmd -PassThru

# Start Frontend
Write-Host "[2/2] Starting AEGIS Frontend on http://localhost:5173..." -ForegroundColor Green
$frontendProcess = Start-Process -FilePath "cmd.exe" -ArgumentList $frontendCmd -PassThru

Start-Sleep -Seconds 2
Start-Process "http://localhost:5173"

Write-Host "`nAEGIS services successfully launched!" -ForegroundColor Cyan
Write-Host "• Frontend UI: http://localhost:5173" -ForegroundColor White
Write-Host "• Backend API: http://localhost:3000" -ForegroundColor White
Write-Host "• Health Check: http://localhost:3000/api/v1/health" -ForegroundColor White
