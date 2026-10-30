# ============================================
# AEGIS Deployment Health Check (PowerShell)
# ============================================

$root = Split-Path -Parent $PSScriptRoot
$agyNode = "$env:APPDATA\Antigravity\bin\agy-node.cmd"
$hasNode = (Get-Command node -ErrorAction SilentlyContinue) -ne $null

if ($hasNode) {
    node "$root\scripts\health-check.js"
} elseif (Test-Path $agyNode) {
    & "$agyNode" "$root\scripts\health-check.js"
} else {
    Write-Error "Node runtime not found."
}
