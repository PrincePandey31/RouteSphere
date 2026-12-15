$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    & docker.exe compose stop
    if ($LASTEXITCODE -ne 0) { throw 'Compose stop failed.' }
} finally { Pop-Location }
