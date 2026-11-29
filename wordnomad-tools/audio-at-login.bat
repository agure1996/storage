@echo off
rem One-time setup: top up missing audio quietly, 10 minutes after you log in to Windows.
rem Replaces the old "Nederlands audio" task. To remove it later:  schtasks /Delete /TN "WordNomad audio" /F
schtasks /Delete /TN "Nederlands audio" /F >nul 2>&1
schtasks /Create /TN "WordNomad audio" /SC ONLOGON /DELAY 0010:00 /TR "pyw.exe \"%~dp0generate_audio.py\" --background" /F
if errorlevel 1 (echo Could not create the task. Right-click this file and choose Run as administrator.) else (echo Done. Audio will top up quietly after each login. Progress: ..\wordnomad-audio\generate.log)
pause
