$ErrorActionPreference='Stop'
& node.exe (Join-Path $PSScriptRoot 'verify-phase2.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Phase 2 live checks failed.' }
