@echo off
setlocal
echo ========================================
echo   PREMIUM TASK FLOW - AUTO LAUNCHER
echo ========================================

:: Ensure we are in the root directory
cd /d "%~dp0"

:: Kill any existing processes on ports 5000 and 5173
echo [System] Clearing existing processes...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5173') do taskkill /f /pid %%a >nul 2>&1

:: Check for node_modules in root
if not exist "node_modules\" (
    echo [System] First time setup: Installing root dependencies...
    npm install
)

:: Run the unified start command
echo [System] Launching Full Application...
echo   - Backend: http://localhost:5000
echo   - Frontend: http://localhost:5173
echo.
npm start

pause


