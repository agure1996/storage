@echo off
rem Starts WordNomad: the database (Docker), the backend (wordnomad-api) and the web app (wordnomad-web),
rem then opens the web app in Chrome as its own window (Chrome's speech recognition, Google's, hears you best; the native
rem voices come from the recordings, whatever the browser). Edge if Chrome isn't installed. Lives in wordnomad-tools.
rem   WordNomad.bat        normal: real Claude (needs ANTHROPIC_API_KEY)
rem   WordNomad.bat fake   free: a local fake Claude instead (see wordnomad-api\fake-claude\README.md)
cd /d "%~dp0"
set "API=%~dp0..\wordnomad-api"
set "WEB=%~dp0..\wordnomad-web"
set "JAR=%API%\target\wordnomad-api.jar"
set "COMPOSE_PROFILE="
set "SPRING_PROFILE="
if /i "%~1"=="fake" (
  set "COMPOSE_PROFILE=--profile fake-claude"
  set "SPRING_PROFILE=--spring.profiles.active=fake-claude"
)
if not exist "%JAR%" (
  echo The backend isn't built yet. In %API% run:  mvn package
  echo Then run WordNomad.bat again.
  pause
  exit /b 1
)
rem Quietly top up missing audio in the background (a small batch each time; log in ..\wordnomad-audio\generate.log)
start "" /min pyw "%~dp0generate_audio.py" --background
rem The database (and, with "fake", the fake Claude) run in Docker. --wait returns once they are healthy.
docker compose -f "%API%\compose.yaml" %COMPOSE_PROFILE% up -d --wait
if errorlevel 1 (
  echo.
  echo Could not start the database. Is Docker Desktop running? Start it, then run WordNomad.bat again.
  pause
  exit /b 1
)
rem Java: JAVA_HOME if set (IntelliJ's JDK lives in %USERPROFILE%\.jdks), else whatever "java" is on PATH. Needs Java 21.
set "JAVA=java"
if defined JAVA_HOME set "JAVA=%JAVA_HOME%\bin\java"
rem cmd /k keeps the window open if the server stops, so you can read the error instead of it vanishing.
start "WordNomad server (close to stop)" /min cmd /k ""%JAVA%" -jar "%JAR%" --wordnomad.audio.dir="%~dp0..\wordnomad-audio" %SPRING_PROFILE%"
rem The web app waits for the server to be healthy before it starts. BROWSER=none: it doesn't open a tab itself;
rem this script opens it in Chrome app mode instead (its own window, no tabs or address bar, like a desktop app).
set "BROWSER=none"
start "WordNomad web app (close to stop)" /min cmd /c "cd /d "%WEB%" && npm run dev"
echo Waiting for WordNomad to start (the first start can take a minute)...
set /a TRIES=0
:wait_web
curl -s -o nul http://localhost:5173/ && goto open_app
set /a TRIES+=1
if %TRIES% geq 180 (
  echo WordNomad did not start within 6 minutes. Check the two minimised WordNomad windows for errors.
  pause
  exit /b 1
)
timeout /t 2 /nobreak >nul
goto wait_web
:open_app
set "CHROME="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if defined CHROME (
  start "" "%CHROME%" --app=http://localhost:5173/today --window-size=1440,960
) else (
  start "" msedge --app=http://localhost:5173/today --window-size=1440,960
)
