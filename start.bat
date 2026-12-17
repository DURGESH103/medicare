@echo off
rem Starts the whole project on this PC: the Django API in its own window, then the shop.
cd /d "%~dp0backend"
echo Preparing the database...
.venv\Scripts\python manage.py migrate || goto failed
.venv\Scripts\python manage.py load_shop || goto failed

curl -s -o nul http://127.0.0.1:8000/api/categories/ && goto shop
start "MediCare API - keep this window open" cmd /k .venv\Scripts\python manage.py runserver
echo Waiting for the API...
set tries=0
:wait
curl -s -o nul http://127.0.0.1:8000/api/categories/ && goto shop
set /a tries+=1
if %tries% geq 60 goto failed
ping -n 2 127.0.0.1 >nul
goto wait

:shop
echo The API is running. Starting the shop at http://localhost:3000
cd /d "%~dp0frontend"
call npm run dev
pause
exit /b

:failed
echo.
echo It did not start. Read the message above. Is MySQL running?
pause
exit /b 1
