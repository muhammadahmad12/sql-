@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js from https://nodejs.org then run this again.
  pause
  exit /b 1
)
if not exist "node_modules\" (
  echo First-time setup: npm install
  call npm install
  if errorlevel 1 pause & exit /b 1
)
if not exist ".env" (
  echo.
  echo ERROR: No .env file. Copy env.example.txt to .env and fill in values.
  echo.
  pause
  exit /b 1
)
echo Starting agent…
node index.js
pause
