@echo off
rem Starts the backend and the frontend in two windows.
start "Hostel Portal backend" /D "%~dp0server" cmd /k npm run dev
start "Hostel Portal frontend" /D "%~dp0client" cmd /k npm start
echo Wait until the frontend window says it is ready, then open http://localhost:4200
pause
