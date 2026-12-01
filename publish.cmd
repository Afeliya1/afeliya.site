@echo off
setlocal
cd /d "%~dp0"

where git >nul 2>nul
if errorlevel 1 (
  set "GIT=%LOCALAPPDATA%\Programs\PortableGit\cmd\git.exe"
) else (
  set "GIT=git"
)

call build.cmd
if errorlevel 1 exit /b 1

"%GIT%" branch -D gh-pages-deploy >nul 2>nul
"%GIT%" subtree split --prefix dist -b gh-pages-deploy
if errorlevel 1 exit /b 1

"%GIT%" push origin gh-pages-deploy:gh-pages --force
if errorlevel 1 exit /b 1

"%GIT%" branch -D gh-pages-deploy >nul 2>nul
echo.
echo Published: https://afeliya1.github.io/afeliya.site/
