$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
 $env:PLAYWRIGHT_BROWSERS_PATH=Join-Path $PWD.Path '.cache/playwright'
 & npm.cmd install --prefix tests/browser --no-package-lock --no-audit
 if ($LASTEXITCODE -ne 0) { throw 'Browser dependency install failed.' }
 & node.exe tests/browser/node_modules/playwright/cli.js install chromium
 if ($LASTEXITCODE -ne 0) { throw 'Browser download failed.' }
 & node.exe tests/browser/smoke.mjs
 if ($LASTEXITCODE -ne 0) { throw 'Browser smoke failed.' }
} finally { Pop-Location }
