@echo off
title Sakura Speak – Backend
color 0A
echo ==============================================
echo   Sakura Speak ^| FastAPI Backend
echo ==============================================
echo.

cd /d "%~dp0backend"

REM ── Check if venv exists, create it if not ───────────────────────────────────
if not exist "venv\Scripts\activate.bat" (
    echo [1/3] Creating virtual environment...
    python -m venv venv
    echo       Done.
) else (
    echo [1/3] Virtual environment found.
)

REM ── Activate venv ────────────────────────────────────────────────────────────
echo [2/3] Activating virtual environment...
call venv\Scripts\activate.bat

REM ── Install / upgrade dependencies ───────────────────────────────────────────
echo [3/3] Installing dependencies...
pip install -q -r requirements.txt

echo.
echo ==============================================
echo  Starting API on http://localhost:8000
echo  Interactive docs: http://localhost:8000/docs
echo  Press Ctrl+C to stop.
echo ==============================================
echo.

REM ── Run uvicorn from inside backend/ so relative imports resolve ─────────────
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

pause
