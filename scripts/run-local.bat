@echo off
echo Starting services...

REM User Service
start "User Service" cmd /k "cd /d "%~dp0..\services\user-service" && rmdir /s /q venv 2>nul && python -m venv venv && call venv\Scripts\activate && pip install -r requirements.txt && uvicorn app:app --reload --port 8001"

timeout /t 5 /nobreak >nul

REM Product Service
start "Product Service" cmd /k "cd /d "%~dp0..\services\product-service" && rmdir /s /q venv 2>nul && python -m venv venv && call venv\Scripts\activate && pip install -r requirements.txt && uvicorn app:app --reload --port 8002"

timeout /t 5 /nobreak >nul

REM Order Service
start "Order Service" cmd /k "cd /d "%~dp0..\services\order-service" && rmdir /s /q venv 2>nul && python -m venv venv && call venv\Scripts\activate && pip install -r requirements.txt && set USER_SERVICE_URL=http://localhost:8001 && set PRODUCT_SERVICE_URL=http://localhost:8002 && uvicorn app:app --reload --port 8003"

timeout /t 10 /nobreak >nul

REM Frontend
start "Frontend" cmd /k "cd /d "%~dp0..\frontend" && npm install && npm start"

echo Services and frontend starting...
echo - User Service: http://localhost:8001
echo - Product Service: http://localhost:8002
echo - Order Service: http://localhost:8003
echo - Frontend: http://localhost:3000
pause