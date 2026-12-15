$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
 foreach ($task in @('typecheck','test','build')) {
  & npm.cmd run $task
  if ($LASTEXITCODE -ne 0) { throw "$task failed" }
 }
 & .\.venv\Scripts\python.exe -m pytest -q
 if ($LASTEXITCODE -ne 0) { throw 'Python tests failed' }
 & node.exe --test tests/phase7/docs.test.mjs
 if ($LASTEXITCODE -ne 0) { throw 'Documentation tests failed' }
} finally { Pop-Location }
