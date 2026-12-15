$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
 & npm.cmd exec --workspace '@routesphere/backend' -- tsx scripts/dispatch-worker.ts
 if ($LASTEXITCODE -ne 0) { throw 'Dispatch worker stopped with an error.' }
} finally { Pop-Location }
