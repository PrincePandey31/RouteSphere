$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-phase4.ps1
    if ($LASTEXITCODE -ne 0) { throw 'Phase 5 quality checks failed.' }
    Write-Host 'Phase 5 automated quality checks passed.' -ForegroundColor Green
} finally { Pop-Location }
