param([ValidateSet('extractive','groq')][string]$Provider='extractive')
$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (-not (Test-Path .env)) { throw 'Run setup-phase6 first.' }
    $lines=@(Get-Content .env | Where-Object { $_ -notmatch '^AI_(PROVIDER|GROQ_API_KEY|GROQ_MODEL|ALLOW_SYNTHETIC_HOSTED)=' })
    $lines+= "AI_PROVIDER=$Provider"
    if ($Provider -eq 'groq') {
        $model=Read-Host 'Enter a currently available Groq chat model ID from console.groq.com'
        if ($model -notmatch '^[a-zA-Z0-9._/-]{1,150}$') { throw 'Invalid model ID.' }
        $secure=Read-Host 'Groq API key (hidden)' -AsSecureString
        $key=[System.Net.NetworkCredential]::new('', $secure).Password
        if ($key -notmatch '^[a-zA-Z0-9_-]{12,200}$') { throw 'Invalid API key format.' }
        $confirm=Read-Host 'Confirm only synthetic logistics status data may be sent to Groq (type YES)'
        if ($confirm -cne 'YES') { throw 'Hosted mode not enabled.' }
        $lines+= @("AI_GROQ_MODEL=$model", "AI_GROQ_API_KEY=$key", 'AI_ALLOW_SYNTHETIC_HOSTED=true')
    }
    Set-Content .env -Value $lines -Encoding ascii
    Write-Host "Provider set to $Provider. Restart API and AI service. Do not commit .env."
} finally { Pop-Location }
