@echo off
rem One-time setup: top up missing Dutch audio quietly, 10 minutes after you log in to Windows.
rem To remove it later:  schtasks /Delete /TN "Nederlands audio" /F
schtasks /Create /TN "Nederlands audio" /SC ONLOGON /DELAY 0010:00 /TR "pyw.exe \"%~dp0generate_audio.py\" --background" /F
if errorlevel 1 (echo Could not create the task. Right-click this file and choose Run as administrator.) else (echo Done. Audio will top up quietly after each login. Progress: audio\generate.log)
pause
