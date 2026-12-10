@echo off
chcp 65001 >nul
cd /d "%~dp0"
netstat -ano | findstr ":8310 " | findstr LISTENING >nul
if errorlevel 1 (
  start "again server" /min node server.js
  timeout /t 1 /nobreak >nul
)
start "" http://localhost:8310/editor.html
