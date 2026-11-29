# storage

Abbas's working folder. Its main contents are **WordNomad**, a language-learning app (English → Dutch, English → Arabic with Khaleeji and Egyptian), and the older Dutch study pages it grew out of.

| Folder | What it is | More |
|---|---|---|
| [`wordnomad-api`](wordnomad-api) | The backend: Java 21, Spring Boot 3.5, PostgreSQL in Docker, contract-first OpenAPI. Stores progress, serves the course content and voices, and calls Claude for the Gesprek page. | [README](wordnomad-api/README.md) |
| [`wordnomad-web`](wordnomad-web) | The web app: React 19, TypeScript, Vite. | [README](wordnomad-web/README.md) |
| [`wordnomad-tools`](wordnomad-tools) | Scripts: start everything (`WordNomad.bat`), record the native voices, download the background photos. | [README](wordnomad-tools/README.md) |
| `wordnomad-audio` | The recorded voices (`index.js` + `nl\`, `en\`, `ar\`). Only `index.js` is in git; rebuild the recordings with `py generate_audio.py` in `wordnomad-tools`. | |
| [`Nederlands`](Nederlands) | The original Dutch study pages (plain HTML/JS), from before WordNomad. Kept for reference. | |

## Start WordNomad

You need JDK 21, Maven, Node.js 22, Docker Desktop (running), Python, and Chrome.

```powershell
cd wordnomad-api;  mvn clean package     # build the backend once, and after every backend change
cd ..\wordnomad-web; npm install         # once, and whenever package.json changes
..\wordnomad-tools\WordNomad.bat         # database + backend + web app, opens in Chrome
```

`WordNomad.bat fake` runs with a free local fake Claude instead of the real one.

## The Claude API key

The backend reads it from the **`ANTHROPIC_API_KEY` environment variable**. It is never stored in a file in this repo (`application.yml` only says `api-key: ${ANTHROPIC_API_KEY:}`).

```powershell
setx ANTHROPIC_API_KEY "sk-ant-..."      # once; then open a new terminal before starting WordNomad
```

## Not in git (see `.gitignore`)

- Build output and dependencies (`target/`, `node_modules/`, `dist/`).
- The recorded voices and the background photos: rebuild them with `generate_audio.py` and `get_backgrounds.py` in `wordnomad-tools`.
- Secrets, logs and backups (`.env`, `*.bak*`, `anthropic-key.txt`).
