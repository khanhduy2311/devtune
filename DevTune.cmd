@echo off
setlocal
cd /d "%~dp0"
curl.exe --silent --max-time 2 http://127.0.0.1:5217/ | findstr /C:"<title>DevTune" >nul
if not errorlevel 1 (
  start "" http://127.0.0.1:5217/
  exit /b 0
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run dev -- --host 127.0.0.1 --open
if not errorlevel 1 exit /b 0
:failed
echo Please check Node.js and port 5217.
pause
exit /b 1
