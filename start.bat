@echo off
title Sakura Speak — All-in-One Runner
color 0e

echo ==============================================
echo   Sakura Speak ^| All-in-One System
echo ==============================================
echo.

set ROOT=%~dp0
echo [DEBUG] Project root: "%ROOT%"

REM ── 1. Start Backend (FastAPI) ──────────────────────────────────────────────
echo [1/2] Starting FastAPI Backend (Port 8000)...
echo       Checking venv...
if not exist "%ROOT%backend\venv\Scripts\python.exe" (
    echo ERROR: Backend virtual environment not found in %ROOT%backend\venv
    echo Please run run_backend.bat first to set it up.
    pause
    exit /b
)

start "Sakura Backend" cmd /k "cd /d "%~dp0backend" && echo Starting Backend... && venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

timeout /t 3 /nobreak > nul

REM ── 2. Start Frontend (React/Vite) ──────────────────────────────────────────
echo [2/2] Starting React Frontend (Port 5173)...
echo       Checking node_modules...
if not exist "%ROOT%frontend\node_modules" (
    echo [INFO] node_modules not found, trying npm install...
    start /wait "Installing Dependencies" cmd /c "cd /d "%~dp0frontend" && npm.cmd install"
)

start "Sakura Frontend" cmd /k "cd /d "%~dp0frontend" && echo Starting Frontend... && npm.cmd run dev"


echo.
echo ==============================================
echo  ✅ System Launching!
echo.
echo  If new windows didn't open or closed immediately:
echo  1. Check if antivirus is blocking 'start'
echo  2. Check the errors in the new windows
echo.
echo  Student Portal  -> http://localhost:5173
echo  Teacher Login   -> http://localhost:5173/teacher/login
echo  API Docs        -> http://localhost:8000/docs
echo ==============================================
echo.
pause
