@echo off
setlocal
cd /d "%~dp0"

if exist dist rmdir /s /q dist
mkdir dist

copy /y index.html dist\ >nul
xcopy public dist /e /i /y >nul

echo Done: %cd%\dist
echo Local: python -m http.server 8080 --directory dist
endlocal
