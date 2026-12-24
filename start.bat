@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo First run: installing dependencies, please wait...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [ERROR] Failed to install dependencies.
    pause
    exit /b 1
  )
)

python -c "import pdfplumber" >nul 2>nul
if errorlevel 1 echo [INFO] Optional PDF fallback unavailable. Install Python and run python -m pip install pdfplumber

echo Starting DocLens... The browser will open automatically.
call npm run dev

pause