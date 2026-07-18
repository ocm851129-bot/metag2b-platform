$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot\.."

$secretLine = Get-Content .env | Select-String '^SYNC_SECRET='
$secret = $secretLine.ToString().Split('=', 2)[1].Trim('"')

$logFile = Join-Path $PSScriptRoot "sync-cron.log"
$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

try {
    $res = Invoke-WebRequest -Uri "http://localhost:3010/api/sync" -Method POST `
        -Headers @{ "x-sync-secret" = $secret; "Content-Type" = "application/json" } `
        -Body '{"type":"bids","daysBack":1}' -UseBasicParsing -TimeoutSec 300
    Add-Content -Path $logFile -Value "[$timestamp] OK: $($res.Content)"
} catch {
    Add-Content -Path $logFile -Value "[$timestamp] ERROR: $_"
}
