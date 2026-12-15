$ErrorActionPreference = 'Stop'
$targets = @(
    @{Name='Route';Url='http://127.0.0.1:8171/ready'},
    @{Name='Tracking';Url='http://127.0.0.1:8172/ready'},
    @{Name='AI foundation';Url='http://127.0.0.1:8173/ready'},
    @{Name='API';Url='http://127.0.0.1:5075/ready'},
    @{Name='Web proxy';Url='http://127.0.0.1:3075/api/platform/health'},
    @{Name='Web page';Url='http://127.0.0.1:3075/'}
)
foreach ($target in $targets) {
    $ok = $false
    $deadline = (Get-Date).AddSeconds(90)
    do {
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $target.Url -TimeoutSec 5
            if ($response.StatusCode -eq 200) {
                if ($target.Name -eq 'API' -or $target.Name -eq 'Web proxy') {
                    $data = $response.Content | ConvertFrom-Json
                    if ($data.status -ne 'ready' -or $data.aiEnabled -ne $false) { throw 'Unexpected readiness payload.' }
                    foreach ($name in @('postgres','redis','route','tracking','ai')) { if ($data.checks.$name -ne 'up') { throw "Dependency not ready: $name" } }
                } elseif ($target.Name -eq 'Web page') {
                    if ($response.Content -notmatch 'Logistics command center') { throw 'Unexpected web page.' }
                } else {
                    $data = $response.Content | ConvertFrom-Json
                    if ($data.status -ne 'ready' -or $data.capabilities_enabled -ne $false) { throw 'Unexpected service readiness.' }
                }
                $ok = $true
            }
        } catch { Start-Sleep -Seconds 2 }
    } while (-not $ok -and (Get-Date) -lt $deadline)
    if (-not $ok) { throw "FAIL: $($target.Name) at $($target.Url). Inspect its terminal and docker compose logs." }
    Write-Host "PASS: $($target.Name)" -ForegroundColor Green
}
Write-Host 'Phase 1 end-to-end smoke verification passed.' -ForegroundColor Green
