@echo off
title Sakura Speak – Frontend
color 0B
echo ==============================================
echo   Sakura Speak ^| React Frontend
echo ==============================================
echo.

cd /d "%~dp0frontend"

REM ── Check Node is available ──────────────────────────────────────────────────
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH.
    echo Please download from https://nodejs.org and restart this script.
    pause
    exit /b 1
)

REM ── Install dependencies ──────────────────────────────────────────────────────
if not exist "node_modules" (
    echo [1/2] Installing npm packages ^(first run only^)...
    npm.cmd install
) else (
    echo [1/2] node_modules found. Skipping install.
)

echo.
echo ==============================================
echo  Starting frontend on http://localhost:5173
echo  Press Ctrl+C to stop.
echo ==============================================
echo.

npm.cmd run dev

pause
