$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    $env:npm_config_cache = Join-Path $root '.cache\npm'
    & npm.cmd run typecheck
    if ($LASTEXITCODE -ne 0) { throw 'Typecheck failed.' }
    & npm.cmd test
    if ($LASTEXITCODE -ne 0) { throw 'Node tests failed.' }
    & .\.venv\Scripts\python.exe -m pytest -q
    if ($LASTEXITCODE -ne 0) { throw 'Python tests failed.' }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Production build failed.' }
    Write-Host 'Phase 1 automated quality checks passed.' -ForegroundColor Green
} finally { Pop-Location }
