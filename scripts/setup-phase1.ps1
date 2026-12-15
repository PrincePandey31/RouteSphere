$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    foreach ($cmd in @('node.exe', 'npm.cmd', 'python.exe', 'git.exe', 'docker.exe')) {
        if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "Missing prerequisite: $cmd" }
    }
    & node.exe -e "const [a,b]=process.versions.node.split('.').map(Number);if(a<22||(a===22&&b<13))process.exit(1)"
    if ($LASTEXITCODE -ne 0) { throw 'Node.js 22.13 or newer is required.' }
    & python.exe -c "import sys;sys.exit(0 if (3,11)<=sys.version_info[:2]<(3,15) else 1)"
    if ($LASTEXITCODE -ne 0) { throw 'Use Python 3.11 through 3.14 (3.12 recommended).' }
    & docker.exe info --format '{{.ServerVersion}}'
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop in Linux container mode.' }
    & docker.exe compose version
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose v2 is required.' }
    if (-not (Test-Path .env)) {
        $bytes = New-Object byte[] 24
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $password = -join ($bytes | ForEach-Object { $_.ToString('x2') })
        (Get-Content .env.example -Raw).Replace('REPLACE_WITH_RANDOM_PASSWORD', $password) | Set-Content .env -Encoding ASCII
        Write-Host 'Created .env with a random local database password.'
    }
    if ((Get-Content .env -Raw).Contains('REPLACE_WITH_RANDOM_PASSWORD')) { throw 'Replace placeholder credentials in .env first.' }
    $env:npm_config_cache = Join-Path $root '.cache\npm'
    if (Test-Path package-lock.json) { & npm.cmd ci } else { & npm.cmd install }
    if ($LASTEXITCODE -ne 0) { throw 'npm install failed. Inspect the error above.' }
    if (-not (Test-Path '.venv\Scripts\python.exe')) {
        & python.exe -m venv .venv
        if ($LASTEXITCODE -ne 0) { throw 'Python virtual environment creation failed.' }
    }
    & .\.venv\Scripts\python.exe -m pip install --disable-pip-version-check --no-cache-dir -r requirements.txt
    if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }
    & docker.exe compose --env-file .env up -d --wait --wait-timeout 120
    if ($LASTEXITCODE -ne 0) { throw 'Docker startup failed. Run docker compose ps and docker compose logs.' }
    & docker.exe compose ps
    if ($LASTEXITCODE -ne 0) { throw 'Docker Compose status failed.' }
    Write-Host 'Phase 1 setup finished. Run scripts\test-phase1.ps1, then scripts\start-phase1.ps1.' -ForegroundColor Green
} finally { Pop-Location }
