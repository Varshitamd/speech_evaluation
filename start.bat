@echo off
echo ============================================
echo  Sakura Speak — Starting All Servers
echo ============================================
echo.

REM Activate virtual environment if present
if exist "venv\Scripts\activate.bat" (
    call venv\Scripts\activate.bat
)

echo [1/2] Starting FastAPI backend on port 8000...
start "Sakura API" cmd /k "python -m uvicorn backend.api:app --host 0.0.0.0 --port 8000 --reload"

timeout /t 3 /nobreak > nul

echo [2/2] Starting Streamlit student portal on port 8501...
start "Sakura Student Portal" cmd /k "streamlit run app/streamlit_app.py"

echo.
echo  Student Portal  -> http://localhost:8501
echo  Teacher Dashboard -> http://localhost:8501  (sidebar: Teacher Dashboard)
echo  API Docs        -> http://localhost:8000/docs
echo.
echo Both servers are running in separate windows.
pause
