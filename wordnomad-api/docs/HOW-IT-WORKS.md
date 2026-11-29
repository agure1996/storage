# How it works

What happens inside the server, call by call, and **why** it is built that way. Read [GUIDE.md](GUIDE.md) first for
the folders and words; come here when you want to follow one request from the browser to the database and back.

The diagrams are [Mermaid](https://mermaid.js.org/): GitHub draws them, and so does IntelliJ (Settings → Languages &
Frameworks → Markdown → enable Mermaid). Each section ends with **Why** (the reasons) and **Read the code** (where to start).

**Contents:** [1. The whole system](#1-the-whole-system) · [2. Life of a request](#2-life-of-a-request) ·
[3. Answering a word](#3-answering-a-word) · [4. Adding a word](#4-adding-a-word) ·
[5. Course content and caching](#5-course-content-and-caching) · [6. Working out your level](#6-working-out-your-level) ·
[7. Calling Claude](#7-calling-claude) · [8. The classic pages (retired)](#8-the-classic-pages-retired) ·
[9. Start-up](#9-start-up) · [10. How the tests are built](#10-how-the-tests-are-built) ·
[11. Dialects](#11-dialects) · [12. Recording a voice on request](#12-recording-a-voice-on-request)

---

## 1. The whole system

```mermaid
flowchart LR
    subgraph Browser
        web["React app (wordnomad-web)<br/>localhost:5173"]
    end
    subgraph Server["wordnomad-api (Spring Boot, port 8765)"]
        ctrl["Controllers<br/>(*/api packages)"]
        svc["Services<br/>(use cases)"]
        rules["Pure rules<br/>WordScoring, ProgressCalculator…"]
        repo["Repositories<br/>(Spring Data JPA)"]
        content["Course content<br/>classpath JSON + cache"]
        client["ClaudeClient"]
        speech["SpeechService"]
    end
    db[("PostgreSQL 17<br/>Docker locally")]
    anthropic["Anthropic API<br/>(or fake-claude WireMock)"]
    audio[("wordnomad-audio<br/>recorded voices")]
    tts["edge-tts<br/>(Microsoft neural voices)"]

    web -- "/api/... JSON" --> ctrl
    web -- "/audio/... mp3" --> audio
    ctrl --> svc
    svc --> rules
    svc --> repo --> db
    svc --> content
    svc --> client --> anthropic
    ctrl --> speech --> tts
    speech --> audio
```

Three kinds of data, three homes:

| Data | Example | Lives in | Why there |
|---|---|---|---|
| **Your progress** | word scores, every answer, conversations | PostgreSQL | It changes all the time and is yours: it must survive a cleared browser and follow you to another device. |
| **Course content** | the word bank, sentences, dialogues, listening drills, the pronunciation guide, conversation scenes | JSON files on the classpath | The same for every learner and only changes with a release. See [ADR 0006](adr/0006-course-content-from-the-classpath.md). |
| **Settings** | language pairs, Claude budget, model prices | `application.yml` | They change per environment, not per learner. Any value can be overridden by an environment variable. |
| **Recordings** | every word and sentence in a native voice | mp3 files in `wordnomad-audio` (`index.js` lists them) | Made once (ahead of time by `generate_audio.py`, or on request by `SpeechService`) and served as plain files. |

---

## 2. Life of a request

Every API call goes through the same steps. Here, asking for one word:

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant F as Filters<br/>(ContentEtagFilter…)
    participant I as WordsApi<br/>(generated interface)
    participant C as WordController
    participant L as LanguageCatalog
    participant S as WordService
    participant R as WordProgressRepository
    participant DB as PostgreSQL

    B->>F: GET /api/pairs/en-GB/nl-NL/words/de-fiets
    F->>I: (not a content URL: passes straight through)
    I->>I: validate path: language code pattern, word-id pattern
    I->>C: getWord("en-GB", "nl-NL", "de-fiets")
    C->>L: require("en-GB", "nl-NL")
    L-->>C: LanguagePair (or 404 if the pair isn't configured)
    C->>S: get(pair, "de-fiets")
    S->>R: findIn(pair, "de-fiets")
    R->>DB: SELECT … WHERE source_language=? AND target_language=? AND id=?
    DB-->>R: row
    R-->>S: WordProgress (entity)
    S->>S: WordView.of(word, now): applies today's fading
    S-->>C: WordView
    C->>C: WordApiMapper.toDto(view)
    C-->>B: 200 {"id":"de-fiets","text":"de fiets","currentScore":72.5,…}
```

When something goes wrong, nobody writes an error response by hand. Code throws, and `GlobalExceptionHandler` turns
the exception into an RFC 9457 problem (`application/problem+json`, with `title`, `status` and `detail`):

```mermaid
flowchart TD
    ex["exception thrown anywhere"] --> q1{"ApiException subclass?"}
    q1 -- yes --> own["its own status + message<br/>NotFoundException → 404<br/>BadRequestException → 400<br/>ConflictException → 409<br/>BudgetExceededException → 429<br/>ClaudeNotConfiguredException → 503<br/>ClaudeApiException → 502 / 429"]
    q1 -- no --> q2{"validation failed?<br/>(contract rules)"}
    q2 -- yes --> bad["400 with every broken rule listed"]
    q2 -- no --> boom["500 'Unexpected error'<br/>full stack trace in the log, not in the response"]
```

**Why**
- **Generated interface first** ([ADR 0002](adr/0002-contract-first-api.md)): the contract, not the controller, decides the URL and the validation. If the code drifts from `contract/wordnomad-api.yaml`, the build fails.
- **The pair is checked in the controller**, once, by `LanguageCatalog.require`. Services receive a valid `LanguagePair` and never re-check it ([ADR 0003](adr/0003-language-pair-in-the-url.md)).
- **Entities never leave the service layer as JSON.** The mapper copies fields into a generated `…Dto`. Changing a database column can't silently change the API.
- **500s hide details** from the browser (they can contain internals) but log them in full.

**Read the code:** `word/api/WordController`, `common/error/GlobalExceptionHandler`, `language/LanguageCatalog`.

---

## 3. Answering a word

The most common write in the app: the learner says (or types) whether they knew a word.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant C as WordController
    participant S as WordService
    participant P as WordProgress (entity)
    participant W as WordScoring (pure rules)
    participant R as Repository

    B->>C: POST {pair}/words/de-fiets/answers {"correct":true}
    C->>S: recordAnswer(pair, "de-fiets", true, text, translation)
    S->>R: findIn(pair, "de-fiets")
    alt the word exists
        S->>P: recordAnswer(true, now)
        P->>W: currentScore(stored, lastUsedAt, now)
        P->>W: afterAnswer(current, true)
        Note over P: score, lastUsedAt and counts change
    else first answer ever
        S->>S: text is required (else 400)
        S->>P: WordProgress.firstAnswer(…): 50 if right, 15 if wrong
    end
    S->>R: save(word)
    S-->>C: WordView (with today's score and band)
    C-->>B: 200 Word
```

**The scoring rules** (all in `WordScoring`, all pure functions):

| Rule | Value | Example |
|---|---|---|
| Fading | the stored score × 0.85 for each day unused | 80 → 68 after one day → 57.8 after two |
| Right answer | today's score + 20 (max 100) | 57.8 → 77.8 |
| Wrong answer | today's score − 15 (min 0) | 57.8 → 42.8 |
| First answer | 50 if right, 15 if wrong | a new word you knew starts at 50 |
| Added by hand | 30 | lands in "fading", so it comes up in the next round |
| Bands | 75+ strong · 50+ OK · 25+ fading · below 25 lost | |
| Known | 50 or more | counts toward level milestones |

The score is **never faded in the database**. The table stores the score at `lastUsedAt`; today's value is calculated
every time it is read. That way nothing has to run every night, and the numbers are always exact.

**Why**
- Rules live in a class with no Spring and no database, so `WordScoringTest` checks them with exact numbers in milliseconds.
- The service has `@Transactional`: reading and saving the word happen in one transaction, so two quick answers can't overwrite each other halfway.

**Read the code:** `word/WordScoring`, `word/WordProgress`, `word/WordService#recordAnswer`.

---

## 4. Adding a word

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as WordService
    participant R as Repository
    B->>S: PUT {pair}/words/de-tafel {"text":"de tafel","translation":"table"}
    S->>R: findIn(pair, "de-tafel")
    alt new word
        S->>R: save(WordProgress.added(…)) at score 30
    else you already have it
        S->>R: save(word.rename(text, translation)): score and history kept
    end
    S-->>B: 200 Word
```

**Why `PUT` with the id in the URL?** The browser makes the id from the text (`de tafel` → `de-tafel`, the same rule the
classic pages used), so sending the same request twice gives the same result. That's what `PUT` promises (it is
*idempotent*). `POST` would create a duplicate on a double click.

**Read the code:** `word/WordService#addWord`.

---

## 5. Course content and caching

The word bank (about 100 KB) is read by every page. The first request loads it from the jar; every later one is served
from memory. The browser keeps a copy too, and only re-downloads it when it has changed.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant E as ContentEtagFilter
    participant C as ContentController
    participant S as CourseContentService<br/>(@Cacheable)
    participant M as In-memory cache
    participant F as ClasspathCourseContentSource
    participant J as content/nl-NL/en-GB/word-bank.json

    Note over B,J: First visit
    B->>E: GET {pair}/content/word-bank
    E->>C: forward
    C->>S: wordBank(pair)
    S->>M: key "en-GB → nl-NL:word-bank"?
    M-->>S: miss
    S->>F: readList(pair, WORD_BANK)
    F->>J: read + parse (unknown fields fail)
    F-->>S: 1,022 entries
    S->>M: store
    C-->>E: 200 + Cache-Control: no-cache
    E-->>B: 200 + ETag: "0a3f…" (hash of the body)

    Note over B,J: Every later visit
    B->>E: GET … If-None-Match: "0a3f…"
    E->>C: forward
    C->>S: wordBank(pair)
    S->>M: hit (the file is not read again)
    E->>E: same hash as If-None-Match
    E-->>B: 304 Not Modified, no body
```

Where a file is looked for: `content/{target}/{source}/{file}.json`. A pair that is supported but has no file yet gets
`404 "No word bank for en-GB → fr-FR yet."`; a broken file is a 500 that names the file and the problem.

**Why**
- **Classpath, not a database:** content changes with releases, not with users. Files are reviewed like code, and `CourseContentFilesTest` checks every one on every build. Later each language can move into its own jar (a Maven dependency) with no code change.
- **Target folder first,** because a content jar would hold one target language for every source language.
- **In-memory cache, not Redis:** one server, small read-only data. Redis is for many servers sharing one cache. Switching is `spring.cache.type` plus a dependency.
- **`no-cache` + ETag, not `max-age`:** the browser must ask every time, but the answer is a tiny 304 until the content really changes. With `max-age`, a corrected word could stay wrong in a browser for hours.
- **`CourseContentSource` is an interface,** so the service doesn't care where content comes from (files today, maybe a database tomorrow), and tests can replace it.

**Read the code:** `content/CourseContentService`, `content/ClasspathCourseContentSource`, `content/api/ContentEtagFilter`, `common/config/CacheConfig`.

---

## 6. Working out your level

Nothing about your level is stored. It is calculated from scratch on every `GET {pair}/progress`.

```mermaid
flowchart TD
    req["GET {pair}/progress"] --> ps["ProgressService"]
    ps --> kw["WordService.countKnownWords:<br/>words scoring 50+ today"]
    ps --> at["PracticeService.since(14 days):<br/>recent answers"]
    kw --> calc["ProgressCalculator (pure)"]
    at --> calc
    ps --> fl["LevelFloor:<br/>highest full tier reached"]
    fl --> calc
    calc --> walk["Walk the ladder from the bottom:<br/>stop at the first milestone not fully met,<br/>but never below the floor"]
    walk --> res["current level + the next one's requirements<br/>(each with % done)"]
```

The ladder (`MilestoneLadder`): A0 → A1.1 (100 words) → A1.2 (250 words + dictation of words) → A1 (450 + comprehension and
speaking of words) → A2.1 (650 + dictation of sentences) → A2 (850 + comprehension and speaking of sentences).
B1 and above are shown but locked.

A **skill** requirement (`SkillScore`) passes with **at least 20 answers** in the last 14 days and **70% weighted
accuracy**, where an answer from n days ago counts 0.85ⁿ as much as one from today. Recent practice matters most,
and a bad week a fortnight ago stops counting.

**Why**
- **Calculated, not stored:** nothing can go out of date, and changing a rule changes everyone's level at once, with no migration.
  The one thing stored is the **floor** (`LevelFloor`, table `level_floor`): the highest full tier (A1, A2) reached per pair.
- **Falling back is allowed, down to the floor:** stop practising and words fade, so the steps within a tier (A1.1 ↔ A1.2,
  A1 ↔ A2.1) come and go with what you can do *now*. But a whole tier, once earned, is kept: the level never drops below it.

**Read the code:** `progress/MilestoneLadder`, `progress/ProgressCalculator`, `progress/SkillScore`.

---

## 7. Calling Claude

Gesprek and Uitspraak need Claude. The browser never holds the API key and never writes a prompt: it sends ids (scene,
style), the level and the turns (or, for a sentence check, just the text). This server cleans them, builds the prompt
from the course content, checks the budget, calls Anthropic and records the cost.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant S as ClaudeService
    participant U as ApiUsageRepository
    participant C as AnthropicClaudeClient
    participant A as Anthropic API<br/>(or fake-claude)

    B->>S: POST /api/pairs/{s}/{t}/conversation-marks {scene, style, level, turns, model?}
    S->>S: scene and style known, turns clean and in size? (else 400), under 30 a minute? (else 429)
    S->>S: ConversationPrompts: the prompt from the content
    S->>S: API key configured? (else 503)
    S->>S: model in the allow-list? (else 400)
    S->>U: total cost since the 1st of this month
    S->>S: under the monthly budget? (else 429)
    S->>C: send(model, prompt, maxTokens)
    C->>A: POST /v1/messages (x-api-key, anthropic-version)
    A-->>C: reply + token counts
    C-->>S: ClaudeReply
    S->>S: CostCalculator: tokens × the model's price
    S->>U: save usage row (model, purpose, tokens, cost)
    S-->>B: 200 {text, cost, monthSpend, budget}
```

**Why**
- **Not `@Transactional`:** a database transaction must never stay open while waiting seconds for the network. The usage row is saved on its own afterwards.
- **Prices in `application.yml`:** only listed models can be used, so a typo can't pick an expensive one.
- **`ClaudeClient` is an interface;** only `claude/client/` knows Anthropic's URL and JSON. Swapping provider touches one folder.
- **Prompts on the server:** with a prompt from the browser, anything that can reach the server could use the key for
  anything. Now the browser can only name a scene and send turns. The wording lives in `resources/prompts/`, and
  `ConversationPromptsTest` checks it against prompts recorded from the web app it was moved from.
- **Free local testing:** the `fake-claude` Spring profile points `base-url` at a WireMock container (`fake-claude/` folder) that answers like Claude, for $0. Tests never reach the real API ([ADR 0004](adr/0004-no-real-external-calls-in-tests.md)).

**Read the code:** `claude/ClaudeService`, `claude/client/AnthropicClaudeClient`, `fake-claude/README.md`.

---

## 8. The classic pages (retired)

Before the React app existed, the study pages in the `Nederlands` folder kept everything in browser storage, and a
temporary bridge (`sync/` here, `nlsync.js` there) copied it to and from the database. Once every page was ported, the
bridge and the small page-preferences endpoint (`settings/`) were removed in 0.3.0, and migration
`V3__drop_client_setting.sql` dropped their table. The data the bridge had already copied (words, answers,
conversations) stays: it lives in the normal tables the web app uses.

**Why remove it rather than keep it "just in case":** two ways to write the same data means two sets of rules to keep
in step. One writer (the web app, through the contract) is simpler to reason about and to test.

Since 0.3.1 the server no longer serves the `Nederlands` folder at all. The recorded voices moved to their own folder,
`wordnomad-audio` (`index.js` plus `nl/`, `en/`, `ar/`), served at `/audio/…` (`StaticFilesConfig`), and the tools
that make them (`generate_audio.py`, `WordNomad.bat`) to `wordnomad-tools`. `Nederlands` is an archive.

---

## 9. Start-up

```mermaid
flowchart TD
    start["java -jar / IntelliJ run"] --> dc{"Docker Compose support<br/>(local only)"}
    dc -- "start-only" --> pg["start the postgres container if it isn't running<br/>(and fake-claude with that profile)"]
    pg --> ds["DataSource connects"]
    dc -- "disabled (cloud)" --> ds
    ds --> fw["Flyway runs any new db/migration/V*.sql, in order"]
    fw --> cat["LanguageCatalog checks wordnomad.languages<br/>(bad config stops the app with a clear message)"]
    cat --> web["Tomcat on :8765<br/>API under /api, recorded voices from ../wordnomad-audio,<br/>contract at /openapi/wordnomad-api.yaml"]
```

**Why** fail at start-up: a typo in a language code should stop the app with a clear message, not cause strange 404s
days later. Same for migrations: Flyway refuses to start if a migration that already ran was edited.

**Read the code:** `language/LanguageCatalog`, `common/config/StaticFilesConfig`, `src/main/resources/application.yml`.

---

## 10. How the tests are built

```mermaid
flowchart LR
    subgraph fast["mvn test (no Docker, seconds)"]
        unit["Pure unit<br/>WordScoringTest, SkillScoreTest,<br/>CourseContentFilesTest"]
        svc["Service + Mockito<br/>WordServiceTest, ClaudeServiceTest"]
        slice["@WebMvcTest slice<br/>WordControllerTest, ContentControllerTest"]
        http["HTTP client vs WireMock<br/>AnthropicClaudeClientTest"]
    end
    subgraph full["mvn verify (Docker)"]
        it["@IntegrationTest<br/>whole app + real PostgreSQL<br/>(Testcontainers)"]
    end
    unit --> svc --> slice --> it
```

Pick the smallest kind that can catch the bug:

| You changed… | Write a… | Because |
|---|---|---|
| a rule (scoring, levels, grading) | pure unit test | exact numbers, milliseconds |
| a service's decisions | Mockito service test | no database needed to test "if missing, create" |
| a URL, status code or JSON shape | `@WebMvcTest` | checks the contract without starting everything |
| SQL, a migration, or how parts fit together | `@IntegrationTest` (`*IT`) | only a real PostgreSQL behaves like PostgreSQL ([ADR 0005](adr/0005-postgresql-everywhere.md)) |

Safety nets that stop tests from touching real things: the test datasource points at a closed port unless
Testcontainers provides one (`DatabaseTestSafetyIT`), and Claude points at a closed port with no key
(`ClaudeTestSafetyIT`), so a misconfigured test fails instead of writing to your database or spending money.

**Read the code:** `src/test/java/dev/wordnomad/api/support/` (`IntegrationTest`, `TestDatabase`, `Fixtures`, `TestLanguages`).

---

## 11. Dialects

Arabic is taught as Modern Standard Arabic with a spoken dialect beside it, and the learner picks which: Khaleeji or
Egyptian. Every word, sentence and dialogue line can carry its dialect form in `dialect` and `dialectTransliteration`.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant C as ContentController
    participant L as LanguageCatalog
    participant S as CourseContentService
    participant F as ClasspathCourseContentSource

    B->>C: GET {pair}/content/word-bank?dialect=ar-EG
    C->>L: furtherDialect(pair, "ar-EG")
    L-->>C: "ar-EG" (empty for the default, Khaleeji; 400 for a dialect Arabic doesn't have)
    C->>S: wordBank(pair, "ar-EG")  (cached under its own key)
    S->>F: readDialectForms(pair, "ar-EG")  →  dialects/ar-EG.json
    S->>F: readList(pair, WORD_BANK)
    S->>S: DialectForms.applyTo(each entry): the Egyptian form replaces the Khaleeji one, or null if said as in MSA
    C-->>B: 200 entries with Egyptian in "dialect"
```

The default dialect lives in the content files themselves; each further dialect is an overlay file keyed by the
standard text ([ADR 0007](adr/0007-dialects-as-overlay-files.md)). `conversation.json` adds, per dialect, a **speech
profile** (greeting replies, forms of address, reactions, blessings, politeness, loanwords, what to avoid) and scenes
tagged with where they're set; the web app gives the partner the profile and offers the scenes of the style's dialect.

**Why**
- **One response shape for every dialect:** pages read `dialect` and never need to know which one it is.
- **Overlay, not a copy:** the words, ranks, translations and MSA stay in one place; Egyptian only lists what differs.
- **Keyed by text, checked by tests:** an edited MSA sentence whose Egyptian key no longer matches fails `CourseContentFilesTest` (and `build_egyptian.py`) instead of silently losing its Egyptian.

**Read the code:** `content/DialectForms`, `content/CourseContentService#wordBank(LanguagePair, String)`, `language/LanguageCatalog#furtherDialect`, `tools/arabic-content/`.

---

## 12. Recording a voice on request

Most text is recorded ahead of time by `generate_audio.py` (wordnomad-tools). Anything new (a conversation reply,
something typed into "Hear it") is recorded the first time it's played:

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant S as SpeechService
    participant T as EdgeTtsSynthesizer
    participant A as wordnomad-audio

    B->>B: speak(text): in audio/index.js? play it
    B->>S: POST /api/speech {text, voice: "ar-e"}
    S->>A: ar/<sha1("ar-e|text")[:16]>.mp3 exists?
    alt already recorded
        S-->>B: {url, made: false}
    else new
        S->>T: py -m edge_tts --voice ar-EG-SalmaNeural …  (to a temp file)
        T-->>S: mp3
        S->>A: move into place (never a half-written file)
        S-->>B: {url, made: true}
    end
    B->>A: GET /audio/ar/….mp3 and play
```

**Why**
- **Same file names as `generate_audio.py`:** a text recorded ahead of time is never fetched twice, and one made on request is there for the script too.
- **The browser cleans Arabic before asking** (`spokenArabic` in the web app, mirrored in `generate_audio.py`): no case endings or tanween, and no comma cutting off a short opening word, because the voice garbles both. The file name is made from that cleaned text.
- **503, not an error page, when edge-tts can't be reached:** the browser then falls back to its own voice for that locale, and pauses asking for a minute.

**Read the code:** `speech/SpeechService`, `speech/EdgeTtsSynthesizer`, `speech/SpeechVoice`.

