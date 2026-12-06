@echo off
title TradeAgent - Automatic Startup for Frontend & Backend

REM ======================================
REM TradeAgent - Auto Startup Script
REM ======================================

REM -----------------------------------------------------------------
REM 1. Get the directory where this .bat file resides (project root)
REM -----------------------------------------------------------------
set "PROJECT_ROOT=%~dp0"

REM -----------------------------------------------------------------
REM 2. Start the Backend (FastAPI)
REM    - Uses a new cmd window so it stays alive
REM    - If you get a “command not found” error, make sure you’re
REM      inside a virtual environment or use the full Python path.
REM -----------------------------------------------------------------
echo [1/2] Starting Backend (FastAPI)...
start "Backend - FastAPI" cmd /c "cd /d \"%PROJECT_ROOT%backend\" && uvicorn main:app --reload"

REM -----------------------------------------------------------------
REM 3. Wait a couple of seconds to give the backend a moment to
REM    initialize (prevents race conditions on very slow machines)
REM -----------------------------------------------------------------
timeout /t 3 /nobreak >nul

REM -----------------------------------------------------------------
REM 4. Start the Frontend (React + Vite)
REM -----------------------------------------------------------------
echo [2/2] Starting Frontend (React)...
start "Frontend - Vite" cmd /c "cd /d \"%PROJECT_ROOT%frontend\" && npm run dev"

REM -----------------------------------------------------------------
REM 5. Inform the user where to open the apps
REM -----------------------------------------------------------------
echo.
echo ==============================================================
echo Both processes have been launched:
echo   Backend  -> http://localhost:8000
echo   Frontend -> http://localhost:5173
echo.
echo Check the two new windows for live logs.
echo ==============================================================
echo.

REM Keep this window open until you press a key, so the script
REM doesn’t immediately quit and hide any error messages.
echo Press any key to close this window...
pause >nul