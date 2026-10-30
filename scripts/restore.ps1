# ============================================
# AEGIS Safe Database Restore Script (PowerShell)
# ============================================

param (
    [string]$BackupName
)

$root = Split-Path -Parent $PSScriptRoot
$agyNode = "$env:APPDATA\Antigravity\bin\agy-node.cmd"
$hasNode = (Get-Command node -ErrorAction SilentlyContinue) -ne $null

if ($hasNode) {
    node "$root\scripts\restore-backup.js" $BackupName
} elseif (Test-Path $agyNode) {
    & "$agyNode" "$root\scripts\restore-backup.js" $BackupName
} else {
    Write-Error "Node runtime not found."
}
