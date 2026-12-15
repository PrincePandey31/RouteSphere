$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
 if (-not (Test-Path package-lock.json)) { throw 'Create and review package-lock.json using npm install before building.' }
 & node.exe scripts/init-phase7-env.mjs
 if ($LASTEXITCODE -ne 0) { throw 'Configuration failed.' }
 & docker.exe compose --env-file .env.phase7 -f compose.phase7.yml build
 if ($LASTEXITCODE -ne 0) { throw 'Image build failed.' }
 & docker.exe compose --env-file .env.phase7 -f compose.phase7.yml up -d --wait --wait-timeout 240
 if ($LASTEXITCODE -ne 0) { throw 'Stack startup failed. Inspect compose logs.' }
 New-Item -ItemType Directory -Force .local | Out-Null
 $data = & docker.exe compose --env-file .env.phase7 -f compose.phase7.yml run --rm --no-deps -T migrate cat /app/.local/phase2-demo.json
 if ($LASTEXITCODE -ne 0) { throw 'Could not recover isolated demo credentials.' }
 $json = $data -join "`n"
 $null = $json | ConvertFrom-Json
 [IO.File]::WriteAllText((Join-Path $PWD.Path '.local/phase7-demo.json'), $json, [Text.UTF8Encoding]::new($false))
 Write-Host 'Phase 7 isolated stack ready: http://localhost:3097/login'
} finally { Pop-Location }
