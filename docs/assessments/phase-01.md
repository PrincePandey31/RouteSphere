# Phase 1 — foundation evidence checklist

This phase prepares infrastructure for assessments 01–15; it does not by itself complete any full mandatory logistics assessment.

- [ ] Run setup successfully and capture `docker compose ps` showing healthy dependencies.
- [ ] Run automated quality checks and record actual outputs.
- [ ] Run live verifier; capture dashboard screenshot and readiness JSON.
- [ ] Check `git status` and confirm no `.env`, logs, cache, or virtual environment is tracked.
- [ ] Commit source and generated package-lock.json, then push to GitHub.

Capture a transcript locally:

```powershell
New-Item -ItemType Directory -Force docs/evidence/local | Out-Null
Start-Transcript -Path docs/evidence/local/phase1-tests.txt -Force
try {
    powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-phase1.ps1
    if ($LASTEXITCODE -ne 0) { throw 'Quality checks failed' }
} finally { Stop-Transcript }
```

After startup, repeat with `verify-phase1.ps1`, saving a different transcript. Do not publish raw logs without checking for secrets. Capture `npm ls --depth=0`, `python -m pip freeze` (inside the venv) and tool versions. Evidence is intentionally ignored by default; add reviewed, redacted summaries/screenshots explicitly later.

## Known validation status at packaging

Python test suite passed in the packaging environment. Node package installation, frontend/backend tests, production builds, PowerShell execution, and Docker integration were not verified in that environment; perform the commands on Windows before claiming completion.
