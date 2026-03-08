@echo off
echo =======================================================
echo Starting AI Academic Assistant (Optimized for 8GB RAM)
echo =======================================================
echo.
echo Launching services in background windows...

:: Start Python AI Microservice on Port 8000
echo [1/3] Starting Python AI Microservice...
start "AI Microservice (Port 8000)" /MIN cmd /k "cd backend && \"C:\Users\user\AppData\Local\Programs\Python\Python312\python.exe\" -m uvicorn main:app --port 8000 --reload"

:: Wait a brief moment to avoid CPU spike
timeout /t 2 /nobreak >nul

:: Start Node.js Core Backend on Port 5000
echo [2/3] Starting Node.js Core Backend...
start "Node Core Backend (Port 5000)" /MIN cmd /k "cd backend-node && node server.js"

:: Wait a brief moment
timeout /t 2 /nobreak >nul

:: Start React Frontend on Port 5180
echo [3/3] Starting React Frontend...
start "React Frontend (Port 5180)" /MIN cmd /k "cd frontend && npm run dev"

echo.
echo =======================================================
echo All services have been launched!
echo They are running in the minimized command prompt windows on your taskbar.
echo.
echo To access the application:
echo 1. Open your browser to http://localhost:5180
echo.
echo To stop the servers, just close the minimized command prompt windows.
echo =======================================================
timeout /t 5
