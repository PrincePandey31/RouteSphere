$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-phase5.ps1
    if ($LASTEXITCODE -ne 0) { throw 'Phase 6 quality checks failed.' }
    Write-Host 'Phase 6 automated quality checks passed.' -ForegroundColor Green
} finally { Pop-Location }
