@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0.mvn\wrapper\Invoke-Maven.ps1" %*
exit /b %ERRORLEVEL%
