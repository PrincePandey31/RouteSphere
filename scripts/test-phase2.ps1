$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-phase1.ps1
    if ($LASTEXITCODE -ne 0) { throw 'Regression checks failed.' }
    Write-Host 'Phase 2 automated quality checks passed.' -ForegroundColor Green
} finally { Pop-Location }
