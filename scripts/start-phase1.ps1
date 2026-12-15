$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $root '.env'))) { throw 'Run setup-phase1.ps1 first.' }
if (-not (Test-Path (Join-Path $root 'node_modules'))) { throw 'Install Node dependencies first.' }
if (-not (Test-Path (Join-Path $root '.venv\Scripts\python.exe'))) { throw 'Install Python dependencies first.' }
# The launcher uses the documented fixed local ports. Do not stop unrelated processes.
foreach ($port in @(3075,5075,8171,8172,8173)) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) { throw "Port $port already in use. Inspect the owner; no process was stopped." }
}
Push-Location $root
try {
    & docker.exe compose up -d --wait --wait-timeout 120
    if ($LASTEXITCODE -ne 0) { throw 'Database/cache startup failed.' }
} finally { Pop-Location }
$escapedRoot = $root.Replace("'", "''")
function Open-Service([string]$title, [string]$command) {
    $source = "Set-Location -LiteralPath '$escapedRoot'; " + '$Host.UI.RawUI.WindowTitle = ' + "'$title'; " + $command
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($source))
    Start-Process -FilePath powershell.exe -ArgumentList @('-NoProfile','-NoExit','-EncodedCommand',$encoded) | Out-Null
}
foreach ($entry in @(@{Name='route';Port=8171},@{Name='tracking';Port=8172},@{Name='ai';Port=8173})) {
    $command = '$env:PYTHONPATH = Join-Path $PWD.Path ''services''; & .\.venv\Scripts\python.exe -m uvicorn app:app --app-dir services/' + $entry.Name + '-service --host 127.0.0.1 --port ' + $entry.Port
    Open-Service "RouteSphere $($entry.Name)" $command
}
Open-Service 'RouteSphere API' 'npm.cmd run dev:api'
Open-Service 'RouteSphere Web' 'npm.cmd run dev:web'
Write-Host 'Five service terminals opened. Run verify-phase1.ps1 to check actual readiness.'
