$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try { & node.exe .\scripts\verify-phase6.mjs; if($LASTEXITCODE -ne 0){throw 'Phase 6 live verification failed.'} } finally { Pop-Location }
