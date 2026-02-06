$ErrorActionPreference = "Stop"

Write-Host "Starting frontend (Vite)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$PSScriptRoot`"; npm run dev"

Write-Host "Starting backend (FastAPI)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$PSScriptRoot\\backend`"; if (!(Test-Path .venv)) { python -m venv .venv }; .\\.venv\\Scripts\\activate; if (Test-Path requirements.txt) { pip install -r requirements.txt }; if (-not $env:MAYA_FILE_KEY) { $env:MAYA_FILE_KEY = 'REPLACE_ME_FERNET_KEY' }; if (-not $env:MAYA_ADMIN_KEY) { $env:MAYA_ADMIN_KEY = 'REPLACE_ME_ADMIN_KEY' }; uvicorn main:app --reload --host 0.0.0.0 --port 8000"

Write-Host ""
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "Backend:  http://localhost:8000" -ForegroundColor Green
Write-Host ""
Write-Host "Update env vars in this script for production keys." -ForegroundColor Yellow
