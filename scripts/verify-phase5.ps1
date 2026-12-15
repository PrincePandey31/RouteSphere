$ErrorActionPreference='Stop'
& node.exe (Join-Path $PSScriptRoot 'verify-phase5.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Phase 5 live verification failed.' }
