$ErrorActionPreference='Stop'
& node.exe (Join-Path $PSScriptRoot 'verify-phase4.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Phase 4 live verification failed.' }
