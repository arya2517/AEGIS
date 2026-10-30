# ==============================================================================
# AEGIS Private Production Supervisor (Windows PowerShell)
# 
# Features:
# 1. Builds compiled frontend distribution (frontend/dist) if missing.
# 2. Sets NODE_ENV=production.
# 3. Runs single-origin private production server on http://127.0.0.1:3000.
# 4. Supervises the process: auto-restarts on unexpected crash with throttling.
# 5. Intercepts Ctrl+C for safe graceful shutdown.
# ==============================================================================

$root = Split-Path -Parent $PSScriptRoot
$backendDir = "$root\backend"
$frontendDir = "$root\frontend"
$frontendDist = "$frontendDir\dist\index.html"

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "      AEGIS Private Production Supervisor           " -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

# 1. Detect Node Runtime
$nodeBin = "node"
$hasNpm = (Get-Command npm -ErrorAction SilentlyContinue) -ne $null
$agyNode = "$env:APPDATA\Antigravity\bin\agy-node.cmd"

if (-not $hasNpm -and (Test-Path $agyNode)) {
    $nodeCmd = $agyNode
    Write-Host "[i] Using Antigravity bundled Node runtime: $agyNode" -ForegroundColor Yellow
} else {
    $nodeCmd = "node"
    Write-Host "[i] Using system Node runtime: $nodeCmd" -ForegroundColor Yellow
}

# 2. Build Frontend Distribution if missing
if (-not (Test-Path $frontendDist)) {
    Write-Host "[1/2] Compiling frontend production bundle (vite build)..." -ForegroundColor Yellow
    Push-Location $frontendDir
    if (Test-Path "node_modules\vite\bin\vite.js") {
        & $nodeCmd "node_modules\vite\bin\vite.js" build
    } elseif ($hasNpm) {
        npm run build
    }
    Pop-Location

    if (-not (Test-Path $frontendDist)) {
        Write-Error "[-] Frontend build failed. Cannot launch in production mode without frontend/dist."
        exit 1
    }
    Write-Host "[✔] Frontend distribution compiled successfully." -ForegroundColor Green
} else {
    Write-Host "[✔] Frontend distribution already compiled ($frontendDist)." -ForegroundColor Green
}

# 3. Set Production Environment
$env:NODE_ENV = "production"
$env:HOST = "127.0.0.1"
$env:PORT = "3000"

Write-Host "[2/2] Launching supervised AEGIS Backend on http://127.0.0.1:3000..." -ForegroundColor Green
Write-Host "Press Ctrl+C to stop AEGIS safely.`n" -ForegroundColor Gray

# Supervision parameters
$maxRestartsInWindow = 5
$windowSeconds = 60
$crashTimestamps = New-Object System.Collections.Generic.List[DateTime]
$cooldownSeconds = 2
$manualShutdown = $false

# Trap Ctrl+C for graceful shutdown
try { [Console]::TreatControlCAsInput = $false } catch {}

try {
    while (-not $manualShutdown) {
        $startTime = Get-Date
        Write-Host "[$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))] Starting AEGIS server process..." -ForegroundColor Cyan

        # Launch backend process
        $procInfo = New-Object System.Diagnostics.ProcessStartInfo
        $procInfo.FileName = $nodeCmd
        $procInfo.Arguments = "src\server.js"
        $procInfo.WorkingDirectory = $backendDir
        $procInfo.UseShellExecute = $false
        $procInfo.RedirectStandardInput = $false
        
        $proc = [System.Diagnostics.Process]::Start($procInfo)
        Write-Host "[$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))] AEGIS running with PID: $($proc.Id) (Private Loopback Mode)" -ForegroundColor Green

        # Wait for process exit
        $proc.WaitForExit()
        $exitCode = $proc.ExitCode
        $duration = (Get-Date) - $startTime

        if ($exitCode -eq 0) {
            Write-Host "[$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))] AEGIS server exited cleanly (ExitCode: 0)." -ForegroundColor Green
            break
        } else {
            Write-Host "[-] WARNING: AEGIS server process exited unexpectedly with ExitCode: $exitCode (Ran for $([Math]::Round($duration.TotalSeconds, 1))s)" -ForegroundColor Red

            # Prune old crash timestamps
            $now = Get-Date
            $crashTimestamps.Add($now)
            $recentCrashes = $crashTimestamps | Where-Object { ($now - $_).TotalSeconds -le $windowSeconds }

            if ($recentCrashes.Count -ge $maxRestartsInWindow) {
                Write-Host "[-] CRITICAL: Server crashed $($recentCrashes.Count) times within $windowSeconds seconds." -ForegroundColor Red
                Write-Host "[-] Halting supervisor to prevent crash loop. Inspect backend\logs\aegis.log for error details." -ForegroundColor Red
                break
            }

            Write-Host "[i] Auto-restarting server in $cooldownSeconds seconds... (Restart $($recentCrashes.Count)/$maxRestartsInWindow in last ${windowSeconds}s)" -ForegroundColor Yellow
            Start-Sleep -Seconds $cooldownSeconds
        }
    }
} finally {
    Write-Host "`n[$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))] AEGIS Private Production Supervisor stopped." -ForegroundColor Cyan
}
