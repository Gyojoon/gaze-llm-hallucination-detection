
$ErrorActionPreference = "Stop"

# Run from repo root regardless of invocation location
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot ".."))
Set-Location $repoRoot

# Default to the deployed backend ingest endpoint
$ingestUrl = $Env:GAZE_INGEST_WS_URL
if ([string]::IsNullOrWhiteSpace($ingestUrl)) {
	$ingestUrl = "wss://gaze-llm-hallucination-backend.onrender.com/ws/ingest_gaze"
}

Write-Host "Starting Tobii gaze bridge..."
Write-Host "Repo: $repoRoot"
Write-Host "Ingest: $ingestUrl"
Write-Host ""

python scripts/gaze_bridge.py --url $ingestUrl

