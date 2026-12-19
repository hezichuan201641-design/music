@echo off
setlocal
cd /d "%~dp0"
set "PORT=8787"
set "SIZHU_DATA=%~dp0data"
set "SIZHU_BIND=127.0.0.1"
set "SIZHU_PUBLIC_ORIGIN="
set "APPNODE=node"
if exist "runtime\node.exe" set "APPNODE=runtime\node.exe"
"%APPNODE%" -e "process.exit(+process.versions.node.split('.')[0] >= 24 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
 echo Please extract the entire Windows package or install Node.js 24.
 pause
 exit /b 1
)
"%APPNODE%" --env-file-if-exists=.env local.mjs --open
if errorlevel 1 pause
