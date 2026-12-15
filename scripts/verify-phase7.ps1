$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
 & node.exe scripts/verify-phase7.mjs
 if ($LASTEXITCODE -ne 0) { throw 'Phase 7 live checks failed.' }
} finally { Pop-Location }
