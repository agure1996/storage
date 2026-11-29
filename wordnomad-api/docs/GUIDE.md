# Project guide

Read this on your first day. It explains what the app does, what every folder is for, and how to make the most common changes. You don't need to know Spring well to start; each section says which words to look up.

Then read **[HOW-IT-WORKS.md](HOW-IT-WORKS.md)**: it follows each main call through the code with diagrams, and says *why* each part is built the way it is.

**Contents:** [Big picture](#1-the-big-picture) · [Root folder](#2-the-root-folder) · [Java packages](#3-the-java-packages) · [Resources](#4-resources-configuration-and-database) · [Tests](#5-tests) · [Common tasks](#6-common-tasks) · [Rules](#7-rules-that-keep-the-code-healthy) · [Glossary](#8-glossary)

---

## 1. The big picture

A person learns a language (today: Dutch or Arabic, from English) using the WordNomad web app in the browser. This server:

- **stores their progress**: which words they know, every answer they give, their practice conversations;
- **works out their level** (A0 → A2) from that progress;
- **talks to Claude** (an AI model) for them, so the paid API key never sits in the browser;
- **serves the course content** (words, sentences, dialogues, conversation scenes), in the dialect asked for;
- **serves the recorded voices** (`/audio/…`) the web app plays, and records new ones on request.

Everything a learner does belongs to a **language pair**: the language they speak (`source`, e.g. `en-GB`) and the one they learn (`target`, e.g. `nl-NL`). That's why most URLs look like `/api/pairs/en-GB/nl-NL/words`.

### How one request travels

```
Browser
  │  GET /api/pairs/en-GB/nl-NL/words/de-fiets
  ▼
WordController        word/api/        HTTP only: reads the URL, checks the pair, maps the result to JSON
  │
  ▼
WordService           word/            the use case: "get one word with today's score"
  │         └──────▶ WordScoring       a pure rule: how much a score fades per day
  ▼
WordProgressRepository                 database access (Spring Data writes the SQL)
  │
  ▼
PostgreSQL (in Docker locally; Testcontainers in tests)
```

Each layer only talks to the one below it. A controller never touches the database; a service never knows about HTTP or JSON.

The same journey as a sequence diagram, plus errors, caching, levels and Claude: [HOW-IT-WORKS.md](HOW-IT-WORKS.md).

---

## 2. The root folder

| Path | What it is | Do you edit it? |
|---|---|---|
| `pom.xml` | Maven build file: Java version, libraries, plugins (including the code generator). | Sometimes, to add a library. |
| `contract/wordnomad-api.yaml` | **The API contract** (OpenAPI 3). Every URL, request and response is defined here first. | Yes, whenever the API changes. |
| `contract/generator-config.yaml` | Settings for turning the contract into Java (package names, `Dto` suffix). | Rarely. |
| `src/main/java` | The application code. See [section 3](#3-the-java-packages). | Yes. |
| `src/main/resources` | Configuration and database migrations. See [section 4](#4-resources-configuration-and-database). | Yes. |
| `src/test` | Tests and test configuration. See [section 5](#5-tests). | Yes, with every change. |
| `docs/GUIDE.md` | This file. | Keep it true when you change structure. |
| `docs/HOW-IT-WORKS.md` | Each main call followed through the code, with diagrams and the reasons. | Update the diagram when you change a flow. |
| `docs/adr/` | **Architecture decision records**: short notes on *why* big choices were made. Read them before arguing with a choice. | Add one when you make a big choice. |
| `docs/api.http` | Example requests you can run from IntelliJ (open it, press ▶). | Add examples for new endpoints. |
| `target/` | Build output: compiled classes, the jar, **generated code**. Rebuilt every time. | **Never.** Not committed to git. |
| `.editorconfig` | Indentation and line endings, so every editor formats files the same. | No. |
| `.gitignore` | Files git must not commit (build output, IDE files, local databases, secrets). | When a new kind of local file appears. |
| `fake-claude/` | A local fake of the Claude API (WireMock files). Start it with `WordNomad.bat fake`. | When you add a new kind of Claude prompt. |
| `compose.yaml` | The local PostgreSQL database, run in Docker. Started for you by IntelliJ and `WordNomad.bat`. | When the database version or settings change (keep `TestDatabase.IMAGE` the same). |
| `tools/arabic-content/` | The Python files the Arabic course is built from (words, sentences, dialogues, Egyptian forms, speech profiles, Cairo scenes), with checks. See its README. | Yes, to change Arabic content. Never edit the Arabic JSON by hand. |
| `CHANGELOG.md` | What changed in each contract version. | With every contract change. |

---

## 3. The Java packages

All code lives under `src/main/java/dev/wordnomad/api/`. It is grouped **by feature** (words, practice, Claude …), not by layer (all controllers together, all services together). To change how words work, you open one folder.

### The pattern every feature follows

```
word/                       ← the feature: business logic, no HTTP
├── WordService             use cases ("record an answer"); owns transactions
├── WordProgress            entity: one database row, plus the behaviour that changes it
├── WordProgressRepository  database queries
├── WordScoring             pure rules (no Spring, no database): the easiest code to test
├── WordView, WordStats     small records passed from the service to the API layer
└── api/                    ← HTTP only
    ├── WordController      implements the generated WordsApi interface
    └── WordApiMapper       copies fields between our classes and the generated *Dto classes
```

The split exists so that **a contract change only touches `api/`**, and **a rule change only touches the service or a pure class**.

### Package by package

| Package | What it does | Start reading at |
|---|---|---|
| `language/` | Which languages and language pairs exist (from `application.yml`). Turns `en-GB`/`nl-NL` from a URL into a checked `LanguagePair`, or answers 404. | `LanguageCatalog` |
| `word/` | Word scores. A score fades 15% a day when a word isn't practised; right answers raise it, wrong ones lower it. | `WordScoring`, then `WordService` |
| `practice/` | Every answer given in an exercise (dictation, comprehension, speaking, listening), with the time and level. | `PracticeService` |
| `progress/` | The level ladder A0 → A2. Combines "how many words you know" with "how accurate your recent answers are". Stores one thing: the highest full tier reached (A1, A2), below which the level never drops. | `MilestoneLadder`, then `ProgressCalculator` |
| `content/` | Course material that is the same for every learner of a pair: the word bank, example sentences, dialogues, listening drills, the pronunciation guide, conversation scenes and speech profiles (how locals talk). Read from JSON files and cached in memory; a further dialect's forms (`DialectForms`) are laid over them on request. | `CourseContentService`, then `ClasspathCourseContentSource` |
| `conversation/` | Saved practice conversations. The full conversation is stored as JSON; a few facts (scene, average score) get their own columns for listing. | `ConversationService` |
| `claude/` | The proxy to Claude: checks the monthly budget, records what each call cost. | `ClaudeService` |
| `speech/` | Recordings made on request: a native voice for any short text, made once with edge-tts and kept with the other recordings. | `SpeechService` |
| `claude/api/` | *Upstream*: the browser calls us (`conversation-marks`, `conversation-reviews`, `sentence-checks`, `usage`). | `ClaudeController` |
| `claude/conversation/` · `claude/check/` | Gesprek's and Uitspraak's prompts, built on the server from ids and the learner's text; input cleaned, answers checked, rate limited. | `ConversationPrompts`, `SentenceCheckService` |
| `claude/client/` | *Downstream*: we call Anthropic's API. Only this folder knows Anthropic's URL and JSON format. | `ClaudeClient` (interface), `AnthropicClaudeClient` |
| `common/config/` | App-wide setup: the injectable `Clock`, caching (`CacheConfig`), serving the recorded voices and the contract file. | `StaticFilesConfig` |
| `common/error/` | Error handling. Throw an `ApiException` subclass anywhere; `GlobalExceptionHandler` turns it into a JSON error with the right status. | `GlobalExceptionHandler` |
| `common/api/` | Tiny helpers shared by the `api/` packages (e.g. converting times). | `ApiTimes` |

### Generated code (not in `src/`)

Every build reads `contract/wordnomad-api.yaml` and writes Java into `target/generated-sources/openapi`:

- `dev.wordnomad.api.generated.api`: one interface per area (`WordsApi`, `ClaudeApi` …) with URLs and validation;
- `dev.wordnomad.api.generated.model`: the JSON shapes, all ending in `Dto` (`WordDto`, `AnswerRequestDto` …).

Our controllers `implements` those interfaces, so if the code and the contract disagree, **the build fails**. That is the point. Never edit generated files: they are overwritten on the next build.

In IntelliJ, if `dev.wordnomad.api.generated` imports are red, run *Maven → Generate Sources and Update Folders*.

---

## 4. Resources: configuration and database

| Path | What it is |
|---|---|
| `application.yml` | All settings: port, database, languages, Claude model and budget. Any value can be overridden by an environment variable (e.g. `ANTHROPIC_API_KEY`, `DB_URL`). |
| `content/{target}/{source}/*.json` | **Course content** (word bank, sentences, dialogues, pronunciation, conversation), e.g. `content/nl-NL/en-GB/word-bank.json`. Edit these to change what is taught (Arabic: through `tools/arabic-content`); `CourseContentFilesTest` checks them on every build. |
| `content/{target}/{source}/dialects/{locale}.json` | A further dialect's forms, keyed by the standard text, e.g. `content/ar-SA/en-GB/dialects/ar-EG.json` (Egyptian). |
| `db/migration/V1__…sql` … `V4__…sql` | **Flyway migrations**: the database schema, built up step by step. On start-up, Flyway runs any that haven't run yet, in order. |

Two things graduates often get wrong:

1. **Never edit a migration that has already run** (on anyone's machine). Flyway stores a checksum and will refuse to start. Add the next number (`V5__what_changed.sql`) instead.
2. **Settings are not code.** Adding a language is a change to `application.yml`, not a new class. `LanguageCatalog` checks the settings at start-up and stops the app with a clear message if they're wrong.

---

## 5. Tests

Test classes mirror the main packages. Two kinds, by name:

| Name ends in | Runs with | Starts Spring? | Speed |
|---|---|---|---|
| `…Test` | `mvn test` | No, or only the web layer | Fast (milliseconds) |
| `…IT` | `mvn verify` | Yes, the whole app with a real, throwaway PostgreSQL in Docker | Slower (seconds; the first run downloads the image) |

| Kind | Example | Use it to check |
|---|---|---|
| Pure unit | `WordScoringTest`, `LanguageCatalogTest` | rules and calculations, with exact numbers |
| Service + Mockito | `WordServiceTest`, `ConversationServiceTest` | a use case, with the repository faked |
| Web slice (`@WebMvcTest`) | `WordControllerTest` | URL, status code, JSON shape, validation; the service is mocked |
| HTTP client + WireMock | `AnthropicClaudeClientTest` | what we send to an outside API and how we handle its answers |
| Integration (`@SpringBootTest`) | `ProgressApiIT`, `ClaudeProxyIT` | the whole path, with the real database schema |

Helpers in `support/`: `Fixtures` (a frozen "now", the test language pair), `TestLanguages` (a language catalog for web-slice tests), and **`@IntegrationTest`**: put it on every `…IT` class. It starts the app against a throwaway PostgreSQL (`TestDatabase`) so tests never touch your own data; `DatabaseTestSafetyIT` checks that.

**Integration tests need Docker running.** Unit tests (`mvn test`) don't.

**Faster integration tests on your machine.** By default each `mvn verify` starts a fresh PostgreSQL container (a few seconds). To keep it running between runs instead, create `C:\Users\<you>\.testcontainers.properties` (or `~/.testcontainers.properties`) containing:

```
testcontainers.reuse.enable=true
```

Later runs then reconnect in about a second. The schema is still wiped and rebuilt at the start of every run, so old test data never leaks in. CI doesn't have this file, so it always gets a fresh container. To stop the kept container: `docker ps`, then `docker stop <id>`.

If integration tests fail with "Could not find a valid Docker environment" while Docker Desktop is running, check `src/test/resources/docker-java.properties`: newer Docker engines refuse old API versions, and that file sets one they accept.

**No test may call the real Claude API**: it costs money. Tests use Mockito or WireMock (a fake server). `ClaudeTestSafetyIT` fails the build if the test settings could reach Anthropic. See [ADR 0004](adr/0004-no-real-external-calls-in-tests.md).

---

## 6. Common tasks

### Add a field to a response
1. Add it to the schema in `contract/wordnomad-api.yaml`.
2. Build. The `*Dto` class now has the field.
3. Set it in the feature's `XxxApiMapper`. If the data doesn't exist yet, add it to the service's record (e.g. `WordView`).
4. Assert it in the controller test.

### Add an endpoint
1. Add the path and operation to the contract (copy a similar one; give it an `operationId`).
2. Build. The interface gains a new method and **the controller stops compiling**: that's your to-do list.
3. Implement it in the controller: resolve the pair, call the service, map the result.
4. Add the use case to the service, a repository query if needed, and tests for each layer you touched.
5. Add an example to `docs/api.http`.

### Add a database column
1. Add the next migration, e.g. `V5__describe_the_change.sql`, in `db/migration` (PostgreSQL SQL).
2. Add the field to the entity.
3. Run an `…IT` test: it builds the schema from all migrations, so a mistake shows up immediately.

### Add a language
Only `application.yml`: add the language under `wordnomad.languages.supported` and a pair under `pairs`, then its content files under `content/{target}/{source}/`. A right-to-left language sets `direction: rtl`; a language learnt with spoken dialects lists them under `dialects`, the default first (Arabic: Khaleeji `ar-AE`, then Egyptian `ar-EG`). See the README.
For its course material, add `content/{target}/{source}/word-bank.json` (and sentences, dialogues) in the same shape as the Dutch files. Without them, the content endpoints answer 404 for that pair.

### Add a dialect to a language
1. Add it to the language's `dialects` in `application.yml`: a name and a locale with a country (`{ name: Levantine, locale: ar-LB }`); the flag comes from the country.
2. Write its forms in `content/{target}/{source}/dialects/{locale}.json` (`words`, `sentences`, `lines`, each keyed by the standard text). For Arabic, add a builder like `tools/arabic-content/build_egyptian.py`.
3. Optionally add its speech profile and scenes to `conversation.json` (see `tools/arabic-content/speech_profiles.py`), and its two voices to `SpeechVoice`, the contract's `SpeechVoice` enum, `generate_audio.py` and the web app's `audioLibrary` (`DIALECT_VOICES`).
4. Extend `CourseContentFilesTest` the way it checks Egyptian.

### Return an error
Throw the right exception: `BadRequestException` (400), `NotFoundException` (404), `ConflictException` (409), or write a new `ApiException` subclass. Don't build error responses by hand.

---

## 7. Rules that keep the code healthy

- **Controllers stay thin.** They resolve the language pair, map, and delegate. No `if` about business rules.
- **Services never import `dev.wordnomad.api.generated`.** DTOs stay in `api/`.
- **Never return an entity from a controller.** Map it.
- **Business rules go in plain classes first** (`WordScoring`, `ProgressCalculator`). They need no Spring to test.
- **Time comes from the injected `Clock`**, never `Instant.now()`, so tests can freeze time.
- **Anything about progress takes a `LanguagePair`.** No class outside the content files knows it is Dutch.
- **Secrets come from environment variables**, never from files in git.
- **Every change comes with a test.** If it was hard to test, the design is telling you something.

---

## 8. Glossary

| Word | Meaning here |
|---|---|
| **Contract / OpenAPI** | A YAML file describing the HTTP API. We write it first and generate Java from it ("contract-first"). |
| **DTO** | Data Transfer Object: a class that only describes JSON. Ours are generated and end in `Dto`. |
| **Entity** | A class mapped to a database table (`@Entity`). One object = one row. |
| **Repository** | An interface for database access. Spring Data writes the implementation from the method names. |
| **Service** | A class holding use cases. Where `@Transactional` goes. |
| **Mapper** | A class that copies fields between DTOs and our own classes. No logic. |
| **Migration (Flyway)** | A numbered SQL file that changes the schema. Runs once, in order. |
| **Profile** | A named set of extra settings (e.g. `test`) switched on with `spring.profiles.active`. |
| **Docker Compose** | `compose.yaml` describes the local PostgreSQL container. IntelliJ runs and `WordNomad.bat` start it for you. |
| **Testcontainers** | A library that starts real services (here PostgreSQL) in Docker for a test run, then throws them away. |
| **Language pair** | Source language (you speak) + target language (you learn). All progress is stored per pair. |
| **Locale / language code** | A language plus a region, e.g. `nl-NL` (Dutch, Netherlands) vs `nl-BE` (Dutch, Belgium). Format: BCP-47. |
| **ProblemDetail** | The standard JSON shape for errors (RFC 9457): `status`, `title`, `detail`. |
| **WireMock** | A fake HTTP server. Tests use it to fake Anthropic; `fake-claude/` uses it so you can run the whole app without paying for Claude. |
| **Upstream / downstream** | Upstream calls us (the browser); downstream is what we call (Anthropic). |
| **ADR** | Architecture Decision Record: a one-page note of a decision and why. In `docs/adr/`. |
