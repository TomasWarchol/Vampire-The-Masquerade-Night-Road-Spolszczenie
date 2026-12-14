@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instaluj_spolszczenie.ps1" -Przywroc -BezPauzy
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" (
    echo Przywracanie zakonczone bledem ^(kod %RC%^).
)
pause
exit /b %RC%
