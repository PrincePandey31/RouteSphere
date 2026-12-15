$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
 if (-not (Test-Path '.local\phase2-demo.json')) { throw 'Run Phase 2 setup first.' }
 if (-not (Test-Path 'node_modules')) { throw 'Install Phase 1 dependencies first.' }
 & docker.exe compose up -d --wait --wait-timeout 120
 if ($LASTEXITCODE -ne 0) { throw 'Infrastructure startup failed.' }
 & docker.exe compose exec -T postgres psql -U routesphere -d routesphere -v ON_ERROR_STOP=1 -c "SELECT version, applied_at FROM schema_migrations;"
 if ($LASTEXITCODE -ne 0) { throw 'Migration history unavailable. Run Phase 2–4 setup first.' }
 Write-Host 'Phase 5 uses existing Phase 4 schema. Confirm migration 004_tracking_dispatch appears above.'
} finally { Pop-Location }
