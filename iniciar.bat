@echo off
title Sistema de Horarios ITI - Backend
color 0A
echo ================================================
echo    SISTEMA DE HORARIOS ITI
echo    Iniciando servidor backend...
echo ================================================
echo.

cd /d "%~dp0"
python server.py

echo.
echo Servidor detenido. Presiona cualquier tecla para salir...
pause >nul
