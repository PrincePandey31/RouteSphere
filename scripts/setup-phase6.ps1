$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (-not (Test-Path .env)) { throw 'Complete earlier setup first.' }
    $config=Get-Content .env -Raw
    if ($config -notmatch '(?m)^AI_INTERNAL_TOKEN=') {
        $secret=& node.exe -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('hex'))"
        if ($LASTEXITCODE -ne 0) { throw 'Secret generation failed.' }
        Add-Content .env -Value "`r`nAI_INTERNAL_TOKEN=$secret" -Encoding ascii
    }
    if ($config -notmatch '(?m)^AI_PROVIDER=') { Add-Content .env -Value "`r`nAI_PROVIDER=extractive" -Encoding ascii }
    if ($config -notmatch '(?m)^AI_ENABLED=') { Add-Content .env -Value "`r`nAI_ENABLED=true" -Encoding ascii }
    & docker.exe compose up -d --wait --wait-timeout 120
    if ($LASTEXITCODE -ne 0) { throw 'Infrastructure startup failed.' }
    & npm.cmd exec --workspace '@routesphere/backend' -- tsx scripts/phase6-db.ts
    if ($LASTEXITCODE -ne 0) { throw 'Phase 6 migration failed.' }
    Write-Host 'Phase 6 setup complete. Restart API and AI service.' -ForegroundColor Green
} finally { Pop-Location }
