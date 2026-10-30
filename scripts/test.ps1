# ============================================
# AEGIS Test Suite Runner
# ============================================

$root = Split-Path -Parent $PSScriptRoot

$hasNpm = (Get-Command npm -ErrorAction SilentlyContinue) -ne $null
$agyNode = "$env:APPDATA\Antigravity\bin\agy-node.cmd"

Write-Host "Running AEGIS Backend Test Suites..." -ForegroundColor Cyan

Push-Location "$root\backend"
if ($hasNpm) {
    npm test
} elseif (Test-Path $agyNode) {
    Write-Host "[i] Using Antigravity bundled Node runtime..." -ForegroundColor Yellow
    & "$agyNode" node_modules\jest\bin\jest.js --runInBand --detectOpenHandles
} else {
    Write-Error "Neither npm nor Antigravity Node runtime was found."
}
Pop-Location

Write-Host "`nAEGIS Tests Completed." -ForegroundColor Green
