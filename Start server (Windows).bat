@echo off
title Show player
cd /d "%~dp0"
where py >nul 2>nul && (py -3 server\server.py %* & goto end)
python --version >nul 2>nul && (python server\server.py %* & goto end)
echo Python is missing. Install it once from https://www.python.org/downloads/
echo and then start this file again.
echo.
echo Python fehlt. Installiere es einmal von https://www.python.org/downloads/
echo und starte diese Datei dann noch einmal.
:end
echo.
pause
