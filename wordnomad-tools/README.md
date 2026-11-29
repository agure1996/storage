# wordnomad-tools

The scripts that run WordNomad on this computer. They sit next to the other WordNomad folders:

```
Documents\
  wordnomad-api\     the backend (Spring Boot)
  wordnomad-web\     the web app (React)
  wordnomad-audio\   the recorded voices: index.js + nl\, en\, ar\  (served at /audio)
  wordnomad-tools\   this folder
```

| File | What it does |
|---|---|
| `WordNomad.bat` | Starts the database, the backend and the web app, then opens the app in its own Chrome window (Chrome's speech recognition hears you best; Edge if Chrome isn't installed). `WordNomad.bat fake` uses the free local fake Claude. |
| `generate_audio.py` | Records missing phrases with Microsoft's neural voices into `..\wordnomad-audio`. `py generate_audio.py` for everything, `py generate_audio.py ar` for Arabic only (or `nl`, `en`). |
| `phrases.json` | The Dutch phrases and English sound-alikes to record. Arabic (MSA, Khaleeji, and Egyptian from `dialects/ar-EG.json`) is read straight from the course files in `wordnomad-api`, cleaned the way the web app speaks it (no case endings or tanween; see `spoken_arabic`). |
| `get_backgrounds.bat` | Downloads background candidates: for each course (Dutch; Arabic Gulf; Egyptian), 4 sharp 4K photos from Commons' Featured pictures (originals at least 5000 px wide) into `..\wordnomad-web\public\backgrounds\candidates`. Choose one with `py get_backgrounds.py --pick nl 2`; `--more nl` for 4 more, `--list` to see what's set. |
| `audio-at-login.bat` | One-time setup: tops up missing audio quietly 10 minutes after you log in to Windows. |

Run the Python script from this folder: `cd %USERPROFILE%\Documents\wordnomad-tools`.

## After pulling changes

| Changed | Run |
|---|---|
| `wordnomad-api` (contract, Java, content) | `mvn clean verify` in `wordnomad-api`, then restart `WordNomad.bat` |
| `wordnomad-web/package.json` | `npm install` in `wordnomad-web` (WordNomad.bat stops and says so if you forget) |
| Arabic content (new words, sentences, Egyptian forms) | `py generate_audio.py ar`, or let the background top-up record them |
| Only web code | nothing: reload the app |

