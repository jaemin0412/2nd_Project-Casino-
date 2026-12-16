@echo off
chcp 65001 >nul
title Aureum Casino Launcher

set "TOMCAT_DIR=C:\Program Files\Apache Software Foundation\Tomcat 9.0_Tomcat9.0"
set "FRONTEND_DIR=%~dp0frontend"
set "NODE_DIR=%~dp0realtime-server"

echo === Starting Aureum Casino ===

if exist "%TOMCAT_DIR%\bin\catalina.bat" set "CATALINA_HOME=%TOMCAT_DIR%"
if exist "%TOMCAT_DIR%\bin\catalina.bat" start "Aureum - Tomcat" /D "%TOMCAT_DIR%\bin" cmd /k "chcp 65001 >nul & catalina.bat run"

if exist "%FRONTEND_DIR%\package.json" start "Aureum - Vue" /D "%FRONTEND_DIR%" cmd /k "npm run dev -- --host 0.0.0.0"
if exist "%NODE_DIR%\package.json" start "Aureum - Realtime" /D "%NODE_DIR%" cmd /k "npm start"

timeout /t 3 /nobreak >nul
start "" chrome "http://10.5.5.14:5173/login"