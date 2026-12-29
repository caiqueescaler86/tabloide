@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
where git >nul 2>nul
if errorlevel 1 (
  echo Git nao encontrado. Instale Git for Windows para atualizar.
  pause
  exit /b 1
)
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo Esta pasta veio de um ZIP. Para atualizar pelo Git, clone o repositorio.
  echo git clone https://github.com/caiqueescaler86/tabloide.git
  pause
  exit /b 1
)
echo Feche o Estudio anterior antes de continuar.
pause
git pull --ff-only
if errorlevel 1 (
  echo Atualizacao interrompida. Seus arquivos nao foram apagados.
  pause
  exit /b 1
)
echo Atualizacao concluida. O acervo e as campanhas locais foram preservados.
call "%~dp0Iniciar.cmd"
