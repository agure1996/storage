# WordNomad API

> **New here?** Start with [docs/GUIDE.md](docs/GUIDE.md) (what every folder is), then [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)
> (every main call, step by step, with diagrams and the reasons behind it). This README is the quick reference.

The backend for the WordNomad web app ([`wordnomad-web`](../wordnomad-web)). It started Dutch-only and is now multi-language: progress is kept per **language pair** (the language you speak → the one you learn). Two pairs are configured: English → Dutch, and English → Arabic (Modern Standard Arabic with Khaleeji or Egyptian beside it).

It does five jobs:

1. **Stores your progress** in a real database, per language pair, so it survives cleared browser data and can follow you to other devices: word scores, every answer and practice conversations.
2. **Calls Claude for the Gesprek page**, so your API key lives on the server, never in the browser, with a monthly spending cap.
3. **Serves course content** (the word bank, example sentences, listening dialogues and drills, the pronunciation guide, conversation scenes and how locals talk) from JSON files, cached in memory; for a language with several dialects, in the dialect asked for.
4. **Serves the recorded voices** at `/audio/…` from the `wordnomad-audio` folder next to this one (one sub-folder per language).
5. **Records a voice on request** (`POST /api/speech`): a native recording of any short text that isn't recorded yet (a conversation reply, something typed), made once with edge-tts and kept with the others.

Stack: Java 21 · Spring Boot 3.5 · OpenAPI 3 (contract-first, openapi-generator) · Spring Data JPA · Flyway · PostgreSQL 17 (Docker) · JUnit 5 / Mockito / MockMvc / WireMock / Testcontainers.

---

## Run it

You need **JDK 21** (`winget install EclipseAdoptium.Temurin.21.JDK`), **Maven** (`winget install Apache.Maven`; IntelliJ IDEA has both built in) and **Docker Desktop**, running, for the database.

```bash
# 1. build and run all tests (integration tests start their own throwaway PostgreSQL)
mvn verify

# 2. start the database (PostgreSQL 17 in Docker; data survives restarts)
docker compose up -d --wait

# 3. start the app (the recorded voices are read from ../wordnomad-audio, or set WORDNOMAD_AUDIO_DIR)
set ANTHROPIC_API_KEY=sk-ant-...        # PowerShell: $env:ANTHROPIC_API_KEY="sk-ant-..."
java -jar target/wordnomad-api.jar
```

Then start the web app (`npm run dev` in `wordnomad-web`). Shortcuts:
- **From IntelliJ**, just run `WordNomadApplication`: Spring Boot starts `compose.yaml`'s database for you.
- **Day to day**, double-click `WordNomad.bat` in the `wordnomad-tools` folder: it starts the database, this jar (build it once with `mvn package`) and the web app, then opens it in Chrome as its own window (Edge if Chrome isn't installed).

| URL | What |
|---|---|
| <http://localhost:8765/swagger-ui.html> | every endpoint from the contract, try them in the browser |
| <http://localhost:8765/openapi/wordnomad-api.yaml> | the contract itself |
| <http://localhost:8765/actuator/health> | is the server up? |

**IntelliJ:** open the folder as a Maven project. After the first import, and whenever the contract changes, run *Maven tool window → wordnomad-api → Lifecycle → compile* (or right-click `pom.xml` → *Maven → Generate Sources and Update Folders*). That creates the generated interfaces under `target/generated-sources/openapi`; until then IntelliJ shows red imports for `dev.wordnomad.api.generated`.

To add the Maven Wrapper (`mvnw`) so others don't need Maven installed, run `mvn wrapper:wrapper` once and commit the files it creates.

### Practise without paying for Claude

`WordNomad.bat fake` (or the `fake-claude` Spring profile) swaps Anthropic for a local fake that accepts the same requests, returns the same reply shapes and costs nothing. Details in [fake-claude/README.md](fake-claude/README.md).

### Settings

All in `src/main/resources/application.yml`. Each can be overridden with an environment variable.

| Setting | Default | Env var |
|---|---|---|
| Claude API key | none (Gesprek replies "not configured") | `ANTHROPIC_API_KEY` |
| Monthly Claude budget | $5.00 | `WORDNOMAD_CLAUDE_MONTHLYBUDGETUSD` |
| Folder with the recorded voices | `../wordnomad-audio` | `WORDNOMAD_AUDIO_DIR` |
| How to run edge-tts for recordings made on request (`POST /api/speech`) | `py -m edge_tts` | `wordnomad.speech.command` (also `timeout`, `enabled`) |
| Languages and pairs | en-GB → nl-NL, en-GB → ar-SA | edit `wordnomad.languages` (see below) |
| Database | PostgreSQL from `compose.yaml` on `localhost:5432` | `DB_URL`, `DB_USER`, `DB_PASSWORD` |

---

## Languages

Everything you learn belongs to a **language pair**: `source` is the language you already speak, `target` the one you are learning (BCP-47 codes such as `en-GB`, `nl-NL`). Words, answers, conversations and your level are stored per pair, so switching language loads that language's progress. Page preferences and the Claude budget are shared.

The pair is part of every learning URL, so nothing on the server remembers "the current language":

```
GET /api/languages                          which pairs exist (for the language picker)
GET /api/pairs/en-GB/nl-NL/progress         your Dutch level
GET /api/pairs/en-GB/es-ES/progress         404 until Spanish is configured
GET /api/pairs/english/dutch/progress       400: not a language code
```

### Adding a language

Only configuration, no code:

```yaml
wordnomad:
  languages:
    supported:
      - { code: es-ES, name: Español, flag: ES, tts-voice: es-ES-ElviraNeural, speech-locale: es-ES }
    pairs:
      - { source: en-GB, target: es-ES }
```

`flag` is the two-letter country code; the API turns it into the flag emoji (`ES` → 🇪🇸, `Language.flagEmoji`), so
there is nothing else to add for the flag. Dialects get theirs from the country in their locale (`ar-EG` → 🇪🇬).

A language written right to left gets `direction: rtl`; one learnt together with spoken dialects lists them under
`dialects` (name and locale), the default first. Arabic is configured like this:

```yaml
      - { code: ar-SA, name: العربية, flag: SA, tts-voice: ar-SA-ZariyahNeural, speech-locale: ar-SA, direction: rtl, dialects: [ { name: Khaleeji, locale: ar-AE }, { name: Egyptian, locale: ar-EG } ] }
```

Its content files carry `transliteration`, `dialect` and `dialectTransliteration` on words, sentences and dialogue
lines: the default dialect (Khaleeji). A further dialect has its own file, `dialects/<locale>.json` (Egyptian:
`dialects/ar-EG.json`), keyed by the standard text; `?dialect=ar-EG` on the word bank, sentences and dialogues lays it
over the content (`DialectForms`, see [ADR 0007](docs/adr/0007-dialects-as-overlay-files.md)). A dialect the language
doesn't list answers 400. Its `conversation.json` also has a **speech profile** per dialect (how locals greet, address
each other, react, bless and avoid MSA words) and scenes tagged with the dialect they're set in (Gulf or Cairo). Content
files a pair doesn't have (Arabic has no `pronunciation.json` or `listening.json` yet) answer 404, and the web app shows
the rest of the page.

The Arabic content is built from Python files in [tools/arabic-content](tools/arabic-content/README.md), never edited
as JSON by hand.

`LanguageCatalog` checks this at start-up: a pair that uses an undefined language, a badly written code or a default pair that isn't listed stops the app with a clear message.

Where language lives in the code:

| Class | Job |
|---|---|
| `language/LanguageCode` | a valid BCP-47 code; can't be created badly formed |
| `language/LanguagePair` | source + target; every service method that touches progress takes one |
| `language/LanguageCatalog` | the configured languages and pairs; `require(source, target)` turns URL values into a pair or throws 404 |
| `language/api/LanguageController` | `GET /api/languages` |

Controllers call `languages.require(source, target)` first, then pass the `LanguagePair` to the service. Services never see raw language strings.

---

## Contract-first API

The HTTP API is defined **once**, in `contract/wordnomad-api.yaml` (OpenAPI 3). The Java code follows the contract, not the other way round.

```
contract/
├── wordnomad-api.yaml        the contract: every path, request, response and validation rule
└── generator-config.yaml      how Java is generated from it (packages, "Dto" suffix, interfaces only)
```

On every build, `openapi-generator-maven-plugin` reads the contract and writes into `target/generated-sources/openapi`:

- `dev.wordnomad.api.generated.api.*Api`: one Java interface per tag (`WordsApi`, `ClaudeApi` …) with the URL, HTTP method and validation annotations;
- `dev.wordnomad.api.generated.model.*Dto`: the JSON shapes (`WordDto`, `AnswerRequestDto` …).

Each controller `implements` its interface, so **the compiler checks that the code matches the contract**. The build also copies the contract into the jar, so Swagger UI shows exactly the contract.

### Changing the API, step by step

1. Edit `contract/wordnomad-api.yaml` (new path, new field, new validation rule).
2. Build (`mvn compile`, or Generate Sources in IntelliJ). The generated interfaces and DTOs change.
3. Fix whatever no longer compiles: usually the controller method and its mapper.
4. Add or update the controller test.
5. Bump `info.version` in the contract (and `pom.xml`) and add a line to [CHANGELOG.md](CHANGELOG.md). Breaking change before 1.0: bump the minor number (0.2 → 0.3).

**Never edit generated code.** It is rewritten on every build and lives in `target/`, which is not committed. To check the contract by hand before building: `npx @apidevtools/swagger-cli validate contract/wordnomad-api.yaml`. It catches the classic YAML trap: an unquoted comma inside `{ … }` starts a new key (`description: one, two` makes "two" a field), which the generator then rejects.

---

## Project layout

Code is grouped **by feature** (`word/`, `practice/`, `claude/` …), each with the same shape: service, entity, repository and pure rules, plus an `api/` subfolder for HTTP. Generated contract code lives in `target/` and is never edited.

**New to the project? Read [docs/GUIDE.md](docs/GUIDE.md)**: what every folder does, step-by-step recipes (add a field, an endpoint, a column, a language) and a glossary. **[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)** follows each main call through the code with sequence diagrams: answering a word, content and caching, levels, Claude, start-up, tests. The reasons behind the big choices are in [docs/adr/](docs/adr/README.md).

---

## Tests

```bash
mvn test      # unit tests (*Test): fast, no Spring context
mvn verify    # + integration tests (*IT): full app against a throwaway PostgreSQL (Testcontainers, needs Docker)
```

To make integration tests start in about a second instead of several, opt in to container reuse: see "Faster integration tests" in [docs/GUIDE.md](docs/GUIDE.md).

| Kind | Example | What it checks |
|---|---|---|
| Pure unit | `WordScoringTest`, `ProgressCalculatorTest`, `SkillScoreTest` | the rules, with exact numbers |
| Content files | `CourseContentFilesTest`, `ClasspathCourseContentSourceTest` | the real JSON content is complete and consistent; a broken file is reported clearly |
| Service unit (Mockito) | `WordServiceTest`, `ClaudeServiceTest` | use cases with fake repositories/clients |
| Web slice (`@WebMvcTest`) | `WordControllerTest`, `ConversationControllerTest` | the controller honours the contract: URLs, JSON shape, validation, error format |
| HTTP client vs WireMock | `AnthropicClaudeClientTest` | what we send Anthropic (headers, JSON) and how we read replies and errors |
| Integration (`@SpringBootTest`) | `ProgressApiIT`, `ClaudeApiIT`, `ClaudeProxyIT`, `OpenApiContractIT` | the whole stack with the real schema |

### No test ever calls the real Claude API

Several layers make sure of it, so one mistake can't cost money:

1. Service tests mock `ClaudeClient` with Mockito.
2. Tests that need real HTTP (`AnthropicClaudeClientTest`, `ClaudeProxyIT`) start **WireMock**, a fake Anthropic on a random local port, and point `wordnomad.claude.base-url` at it.
3. `application-test.yml` (and `application-default.yml`, for a test that forgets `@ActiveProfiles("test")`) sets no API key and points Claude at `http://127.0.0.1:9`, a closed port.
4. `pom.xml` hides `ANTHROPIC_API_KEY` from Maven test runs.
5. `ClaudeTestSafetyIT` fails the build if the test settings ever point at `anthropic.com` or contain a key.

To test a new Claude feature, copy `ClaudeProxyIT`: stub the reply with `anthropic.stubFor(...)`, call our endpoint, then check both our response and what WireMock received.

---

## API overview

The source of truth is `contract/wordnomad-api.yaml`; a clickable version is at `/swagger-ui.html`. Example requests are in `docs/api.http` (open in IntelliJ and press ▶).

`{pair}` is `/api/pairs/{source}/{target}`, e.g. `/api/pairs/en-GB/nl-NL`.

| Method & path | What |
|---|---|
| `GET /api/languages` | supported languages, pairs and the default pair |
| `GET {pair}/words` | all words, weakest first, with today's faded score |
| `GET {pair}/words/stats` | how many words are strong / ok / fading / lost |
| `PUT {pair}/words/{id}` | add a word to practise (starts at 30), or correct one you have |
| `POST {pair}/words/{id}/answers` | record a right/wrong answer for a word |
| `POST {pair}/attempts` · `GET {pair}/attempts?days=14` | record / list exercise answers |
| `GET {pair}/progress` | current level and what the next milestone needs |
| `GET {pair}/content/word-bank` · `…/sentences` · `…/dialogues` · `…/listening` · `…/pronunciation` · `…/conversation` | course content (cached; ETag, so repeat requests get 304). Word bank, sentences and dialogues take `?dialect=ar-EG` |
| `GET {pair}/conversations` · `GET/PUT {pair}/conversations/{id}` | practice conversations |
| `POST /api/pairs/{s}/{t}/conversation-marks` · `conversation-reviews` · `sentence-checks` · `GET /api/claude/usage` | Claude for Gesprek and Uitspraak (prompts built on the server) and this month's spend |
| `POST /api/speech` | a native recording of a short text in one of the voices (`nl-f`, `ar-g`, `ar-e` …): its URL under `/audio`, made now if needed |

## Look at the data

PostgreSQL runs in Docker (`compose.yaml`). Connect any SQL tool, for example IntelliJ's Database panel, to `jdbc:postgresql://localhost:5432/wordnomad`, user and password `wordnomad`. Or from a terminal: `docker compose exec postgres psql -U wordnomad`.

The data lives in the Docker volume `wordnomad-data`: it survives restarts and `docker compose down`, and is deleted only by `docker compose down -v`.

## Before you deploy anywhere but your own computer

**The API has no login.** It listens on 127.0.0.1 only (`server.address`), so nothing else on the network can reach it. Anyone who can reach it could read your progress and spend your Claude budget (only on Gesprek's and Uitspraak's own prompts, at most 30 and 20 calls a minute). Before it runs on a shared network or in the cloud:

1. Add authentication (Spring Security; even one user with a password is enough to start).
2. Put the API key in the platform's secret store (environment variable from a vault), never in a file.
3. Use a managed PostgreSQL 17 and set `DB_URL`, `DB_USER`, `DB_PASSWORD`. Tests already run on the same engine and version.
4. Lower `WORDNOMAD_CLAUDE_MONTHLYBUDGETUSD` until you trust the setup.

For CI: `mvn verify` needs Docker (GitHub-hosted Ubuntu runners have it) and no secrets. Testcontainers starts its own PostgreSQL; external APIs are faked with WireMock.

## Next steps

1. Serve the web app's built files (`wordnomad-web/dist`) from this server, so one process runs everything.
2. Authentication (see above).
