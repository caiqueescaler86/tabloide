@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
where py >nul 2>nul
if not errorlevel 1 (
  py -3 estudio\server.py
  if errorlevel 1 pause
  exit /b
)
where python >nul 2>nul
if not errorlevel 1 (
  python estudio\server.py
  if errorlevel 1 pause
  exit /b
)
echo Python 3 nao encontrado. Instale ou habilite o Python 3 e tente novamente.
pause
