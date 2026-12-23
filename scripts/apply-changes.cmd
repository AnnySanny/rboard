@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0git-changes.ps1" -Apply
pause