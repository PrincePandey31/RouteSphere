$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    if (-not (Test-Path .env)) { throw 'Phase 1 .env is missing.' }
    if (-not (Test-Path node_modules)) { throw 'Install Phase 1 dependencies first.' }
    $config=Get-Content .env -Raw
    if ($config -notmatch '(?m)^AUTH_JWT_SECRET=') {
        $secret=& node.exe -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('hex'))"
        if ($LASTEXITCODE -ne 0) { throw 'Secret generation failed.' }
        Add-Content -Path .env -Value "`r`nAUTH_JWT_SECRET=$secret" -Encoding ascii
    }
    & docker.exe compose up -d --wait --wait-timeout 120
    if ($LASTEXITCODE -ne 0) { throw 'Infrastructure startup failed.' }
    & npm.cmd exec --workspace '@routesphere/backend' -- tsx scripts/phase2-db.ts migrate
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed.' }
    & npm.cmd exec --workspace '@routesphere/backend' -- tsx scripts/phase2-db.ts seed
    if ($LASTEXITCODE -ne 0) { throw 'Seed failed.' }
    Write-Host 'Phase 2 setup complete. Credentials in .local\phase2-demo.json' -ForegroundColor Green
} finally { Pop-Location }
