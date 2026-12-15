$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (-not (Test-Path .env)) { throw 'Complete Phase 2 setup first.' }
    if (-not (Test-Path .local/phase2-demo.json)) { throw 'Phase 2 demo credentials missing. Complete Phase 2 setup first.' }
    & docker.exe compose up -d --wait --wait-timeout 120
    if ($LASTEXITCODE -ne 0) { throw 'Infrastructure startup failed.' }
    & npm.cmd exec --workspace '@routesphere/backend' -- tsx scripts/phase4-db.ts
    if ($LASTEXITCODE -ne 0) { throw 'Phase 4 migration failed.' }
    Write-Host 'Phase 4 setup complete.' -ForegroundColor Green
} finally { Pop-Location }
