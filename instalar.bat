@echo off
title Instalacion - Sistema de Horarios ITI
color 0B
echo ========================================================
echo    SISTEMA DE HORARIOS ITI
echo    Instalacion y Compilacion Inicial
echo ========================================================
echo.
echo Este proceso instalara las dependencias necesarias
echo y compilara el modulo de backtracking optimizado.
echo.
echo Presiona cualquier tecla para continuar...
pause >nul
cls

cd /d "%~dp0"

echo ========================================================
echo [1/3] Instalando dependencias de Python...
echo ========================================================
echo.
pip install -r requirements.txt
if %errorlevel% neq 0 (
    color 0C
    echo.
    echo ERROR: No se pudieron instalar las dependencias
    echo Asegurate de tener Python 3.11 instalado
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo [2/3] Compilando modulo Cython...
echo ========================================================
echo.
python setup.py build_ext --inplace
if %errorlevel% neq 0 (
    color 0C
    echo.
    echo ERROR: No se pudo compilar el modulo Cython
    echo Asegurate de tener Microsoft Visual Studio C++ Build Tools
    echo o Visual Studio 2022 Community instalado
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo [3/3] Verificando instalacion...
echo ========================================================
echo.
python -c "import backtracking; print('Modulo Cython: OK')"
if %errorlevel% neq 0 (
    color 0C
    echo.
    echo ERROR: El modulo no se pudo importar correctamente
    echo.
    pause
    exit /b 1
)

echo.
color 0A
echo ========================================================
echo    INSTALACION COMPLETADA EXITOSAMENTE!
echo ========================================================
echo.
echo El sistema esta listo para usar.
echo.
echo Pasos siguientes:
echo   1. Ejecuta "iniciar.bat" para iniciar el servidor
echo   2. Abre "index.html" en tu navegador
echo   3. Comienza a crear horarios!
echo.
echo ========================================================
echo.
pause
