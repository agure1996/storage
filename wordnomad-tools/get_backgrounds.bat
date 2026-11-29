@echo off
rem Downloads the photo backgrounds (4K photos of each course's country and speaking places) from Wikimedia Commons.
rem Once is enough. Not keen on one? py get_backgrounds.py --next ar/khan   (see get_backgrounds.py for more)
cd /d "%~dp0"
py get_backgrounds.py %*
pause
