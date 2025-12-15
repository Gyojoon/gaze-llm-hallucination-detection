# Station setup script for Windows PowerShell
# Prepares a participant machine to run backend + frontend locally

param(
  [string]$PythonVersion = "3.10.11",
  [string]$BackendPort = "8002"
)

Write-Host "== Station Setup (Python $PythonVersion, Backend port $BackendPort) =="

# Ensure pyenv-win is available
if (-not (Get-Command pyenv -ErrorAction SilentlyContinue)) {
  Write-Warning "pyenv-win not found. Install from https://github.com/pyenv-win/pyenv-win or ensure Python 3.10 is installed."
} else {
  Write-Host "Using pyenv-win to select Python $PythonVersion"
  pyenv install $PythonVersion
  pyenv shell $PythonVersion
}

# Verify Python
$pythonOK = $false
try {
  $ver = python --version
  Write-Host "Python version: $ver"
  if ($ver -match "3\.10") { $pythonOK = $true }
} catch {}
if (-not $pythonOK) {
  Write-Warning "Python 3.10 not active. Please ensure Python 3.10 is installed and on PATH."
}

# Determine repo root
$repoRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $repoRoot "backend"
$frontendDir = Join-Path $repoRoot "frontend"

# Backend deps
Write-Host "Installing backend dependencies in $backendDir..."
Push-Location $backendDir
try {
  python -m pip install --upgrade pip
  python -m pip install -r requirements.txt
} finally {
  Pop-Location
}

# Frontend deps
Write-Host "Installing frontend dependencies in $frontendDir..."
Push-Location $frontendDir
try {
  if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Warning "npm is not installed. Install Node.js from https://nodejs.org"
  } else {
    npm install
  }
} finally {
  Pop-Location
}

# Create env files if missing
$backendEnv = Join-Path $backendDir ".env"
if (-not (Test-Path $backendEnv)) {
  Write-Host "Creating backend .env placeholder at $backendEnv (edit with DATABASE_URL, GEMINI_API_KEY)"
  @"
# Required for central DB (Supabase recommended)
# DATABASE_URL=postgresql://postgres.<project>:<password>@aws-<region>.pooler.supabase.com:5432/postgres
# Optional
# GEMINI_API_KEY=
# PII_API_KEY=
"@ | Out-File -Encoding UTF8 $backendEnv
}

$frontendEnv = Join-Path $frontendDir ".env.local"
if (-not (Test-Path $frontendEnv)) {
  Write-Host "Creating frontend .env.local at $frontendEnv with localhost defaults"
  @"
VITE_BACKEND_URL=http://localhost:$BackendPort
VITE_GAZE_WS_URL=ws://localhost:$BackendPort/ws/gaze
# Optional
# VITE_APP_MODE=verification
# VITE_PII_API_KEY=
"@ | Out-File -Encoding UTF8 $frontendEnv
}

Write-Host ""
Write-Host "========================================="
Write-Host "Setup complete! Next steps:"
Write-Host "========================================="
Write-Host "1) Edit backend\.env with DATABASE_URL (Supabase) and keys:"
Write-Host "   notepad $backendEnv"
Write-Host ""
Write-Host "2) Start backend (in one terminal):"
Write-Host "   cd $backendDir"
Write-Host "   python .\app\main.py"
Write-Host ""
Write-Host "3) Start frontend (in another terminal):"
Write-Host "   cd $frontendDir"
Write-Host "   npm run dev"
Write-Host ""
Write-Host "4) Check health:"
Write-Host "   curl http://localhost:$BackendPort/api/health"
Write-Host "   curl http://localhost:$BackendPort/api/eye_tracker_status"
Write-Host "========================================="
