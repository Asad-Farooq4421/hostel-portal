@echo off
rem Run this once. It installs the packages and adds the sample data.
rem MongoDB must be running first.
echo Installing backend packages...
cd /d "%~dp0server"
rem Create the settings file from the example, only if it does not exist yet.
if not exist .env copy .env.example .env
call npm install || goto failed
echo Adding sample data...
call npm run seed || goto failed
echo Installing frontend packages. This takes a few minutes...
cd /d "%~dp0client"
call npm install || goto failed
echo.
echo Setup finished. Now run start.bat
pause
exit /b 0
:failed
echo.
echo Something failed. Read the message above.
pause
exit /b 1
