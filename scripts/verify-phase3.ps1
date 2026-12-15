$ErrorActionPreference='Stop'
& node.exe (Join-Path $PSScriptRoot 'verify-phase3.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Phase 3 live verification failed.' }
