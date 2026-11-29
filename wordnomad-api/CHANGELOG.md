# Changelog

Versions follow the API contract (`info.version` in `contract/wordnomad-api.yaml`); `pom.xml` matches it.
Before 1.0.0, a **minor** bump (0.1 → 0.2) means a breaking change; a patch bump (0.2.0 → 0.2.1) means compatible.
Every change to the contract gets an entry here.

## 0.6.0 (2026-11-28) — breaking

Gesprek's prompts are built on the server; the browser can no longer send a prompt.

**Removed (breaking)**
- `POST /api/claude/messages` and `CompletionRequest`.

**Added**
- `POST /api/pairs/{source}/{target}/conversation-marks` (`ConversationMarkRequest`: scene and style ids, level,
  turns) and `POST …/conversation-reviews` (`ConversationReviewRequest`), both answering `CompletionResponse`.
  `ChatTurn`, `TurnFeedback`, `TurnIssue`. The prompt wording moved unchanged from the web app to
  `resources/prompts/` and is checked against prompts recorded from the old code. Turns are cleaned (invisible
  characters, a `"""` that would close the quoted message) and size-checked; 30 Gesprek calls a minute.

## 0.5.0 (2026-11-28) — breaking

Only this computer, and only Gesprek's calls.

**Changed (breaking)**
- `CompletionRequest.purpose` is now required and must be `mark` or `review`; anything else is a 400. The prompt is
  still written by the browser, so `POST /api/claude/messages` now takes only Gesprek's two kinds of call, at most 30
  a minute (429, reason `tooFast`).
- The server listens on 127.0.0.1 only (`server.address`, env `SERVER_ADDRESS`): nothing else on the network can
  reach it or spend the Claude budget.

## 0.4.4 (2026-11-28) — compatible

Sentence checks for the pronunciation page, and Claude errors that say why.

**Added**
- `POST /api/pairs/{source}/{target}/sentence-checks` (`SentenceCheckRequest` → `SentenceCheck`, `CheckedWord`): the
  learner's text corrected, why, a translation and up to six words glossed. The browser sends only the text; the server
  builds the prompt, cleans the text (invisible and control characters, angle brackets, spacing; at most 280
  characters), walls it off from the instructions, reads and cleans Claude's answer, and allows at most 20 checks a
  minute. Billed as purpose `check`. Haiku or Sonnet, like Gesprek.
- `ProblemDetail.reason` and `ProblemDetail.upstreamMessage` on Claude errors: `unreachable`, `keyRefused`,
  `noCredit`, `rejected`, `rateLimited`, `overloaded`, `budgetUsed`; on sentence checks also `tooFast`, `garbled`
  and `cutOff`.
- `CompletionResponse.stopReason`: `max_tokens` when Claude's answer was cut off.

**Changed**
- `wordnomad.claude.models.<id>.thinking`: how to tell each model not to think first (Sonnet 5.5: `between_tools`).
- Sonnet 5.5's price is $2 / $10 per million tokens (was wrongly $3 / $15).

## 0.4.3 (2026-10-25) — compatible

How locals really talk, and Egyptian practice set in Cairo.

**Added**
- `ConversationGuide.profiles` (`SpeechProfile` → `ProfileSection` → `LocalPhrase`): per dialect, the replies greetings
  expect, how people address each other, reactions, everyday blessings, politeness, loanwords and what a local would
  never say. Arabic has Khaleeji and Egyptian (109 phrases, `tools/arabic-content/speech_profiles.py`). The web app
  gives the partner the profile of the style's dialect and shows it as "How locals say it". Empty for Dutch.
- `ConversationScene.dialect`: where a scene is set. The Arabic scenes are Gulf (`ar-AE`), plus seven new Cairo scenes
  (`ar-EG`): a koshary shop, a taxi, the metro, Khan el-Khalili, a street kiosk, a new neighbour and a café chat.

## 0.4.2 (2026-10-25) — compatible

**Added**
- `Dialect.flagEmoji`: the flag of the dialect locale's country (ar-AE → 🇦🇪, ar-EG → 🇪🇬), so the web app can show
  flags instead of names where space is short. A dialect locale without a country (`ar`) now stops the app at start-up.

## 0.4.1 (2026-10-25) — compatible

**Added**
- `Language.flagEmoji`: the flag as an emoji (🇳🇱, 🇸🇦), made from the country code in `flag`, so adding a language
  still needs only its two-letter code. A `flag` that isn't two capital letters now stops the app at start-up.

## 0.4.0 (2026-10-19) — breaking

Egyptian Arabic beside Khaleeji and MSA.

**Changed (breaking)**
- `Language.dialect` is now `Language.dialects`: every dialect a language is taught with, the default first; empty for
  none. In `application.yml`, `dialect-name` / `dialect-locale` become `dialects: [ { name, locale } ]`.

**Added**
- `?dialect=<locale>` on `GET …/content/word-bank`, `…/sentences` and `…/dialogues`: the `dialect` fields come in that
  dialect. Left out (or the default's locale) gives the files as they are; one the language isn't taught with gives
  400. A further dialect's forms live in `content/{target}/{source}/dialects/{locale}.json` (`DialectForms`), keyed by
  the standard text, and are cached per dialect like the rest of the content.
- Egyptian (Cairo) Arabic, `ar-EG`: 568 words, all 320 sentences and every dialogue line
  (`tools/arabic-content/egyptian_*.py`, `build_egyptian.py`).
- `SpeechVoice` `ar-e` and `ar-s`: the Egyptian voices Salma and Shakir.
- `TalkStyle.dialect`: the dialect a conversation style speaks (Khaleeji styles `ar-AE`, the new Egyptian style
  `masri` `ar-EG`), so the partner is heard in that dialect's voice.

## 0.3.3 (2026-10-19) — compatible

**Changed**
- Your level never drops below a full tier (A1, A2) once you have reached it. Words still fade and steps above the
  tier (A1.1 → A1.2, A2.1) still come and go, but falling back under a tier you earned no longer happens. The tier is
  stored per language pair: migration `V4__level_floor.sql`, entity `LevelFloor`; `ProgressCalculator` takes the floor,
  `Milestone.isTier()` says which milestones count. The contract is unchanged.
- The Arabic course grows from 136 to 985 words (451 with their Khaleeji form) and from 30 to 320 example sentences,
  so the A1 and A2 milestones (450 and 850 known words) can be reached, and Practice, the crossword and word search
  have hundreds of words to use. New themes: family, the body, home, food, town, transport, shopping, time, weather,
  colours, everyday verbs (present and past), describing words, numbers, linking words, work and study, health, Gulf
  life (majlis, dalla, bukhoor, kabsa …), countries, and everyday expressions.
- `tools/arabic-content/`: the Python files the Arabic content is built from, with checks (see its README).

## 0.3.2 (2026-10-18) — compatible

Native voices for text that has no recording yet: conversation replies, the Pronunciation box, "Hear it".

**Added**
- `POST /api/speech` (`SpeechRequest`: text up to 400 characters, a `SpeechVoice` such as `ar-g`) → `SpeechClip`
  (`url` under `/audio`, `made`). The server records the text once with edge-tts, the same Microsoft voices and the
  same file names (`<language>/<sha1("voice|text")[:16]>.mp3`) as `generate_audio.py`, and keeps it in the audio
  folder; a text recorded ahead of time is served without asking Microsoft. 503 when it can't (no internet,
  edge-tts missing, refused); the web app then uses the browser's voice.
- Package `speech`: `SpeechService`, `SpeechVoice`, `EdgeTtsSynthesizer` (runs edge-tts with the text in a UTF-8
  file, never through a shell), `SpeechProperties` (`wordnomad.speech.command`, default `py -m edge_tts`;
  `timeout`, default 20 s; `enabled`, default true; all optional).

- `wordnomad.claude.max-output-tokens` goes from 1200 to 2000: the web app now asks Arabic markings and reviews for
  2.5 times Dutch's output tokens (1500 and 2000), because Arabic script takes more tokens and replies were cut off.

Compatible (a new endpoint), so a patch bump.

## 0.3.1 (2026-10-18) — compatible

A second course: Arabic for English speakers, with Gulf Arabic (Khaleeji) side by side with Modern Standard Arabic.

**Added**
- `Language.direction` (`LTR` / `RTL`, required in the response) and `Language.dialect` (optional `Dialect`: name and
  locale, e.g. Khaleeji / `ar-AE`): the web app writes Arabic right to left and offers the spoken dialect next to the
  standard language. Config keys `direction` (default `ltr`), `dialect-name` and `dialect-locale` (both or neither).
  Records `TextDirection`, `Dialect`.
- Optional `transliteration`, `dialect` and `dialectTransliteration` on `WordBankEntry`, `ExampleSentence` and
  `DialogueLine`. Dutch content leaves them out, so Dutch responses don't change.
- Language `ar-SA` (العربية, voice ar-SA-ZariyahNeural, dialect Khaleeji / ar-AE) and pair `en-GB → ar-SA`.
- Content `content/ar-SA/en-GB/`: `word-bank.json` (136 words with vowel marks, transliteration and the Gulf form
  where it differs), `sentences.json` (30), `dialogues.json` (9, A0 to A2) and `conversation.json` (6 Gulf scenes;
  styles MSA, Khaleeji and Like a local). No pronunciation guide or listening drills yet: those endpoints answer 404
  for Arabic and the web app leaves those cards out.
- The recorded voices have their own folder, `../wordnomad-audio`, with one sub-folder per language. Setting
  `wordnomad.audio.dir` (env `WORDNOMAD_AUDIO_DIR`) replaces `wordnomad.frontend.dir` (`WORDNOMAD_FRONTEND_DIR`),
  and only `/audio/**` is served from it: the retired classic pages are no longer served at `/`.
  `StaticFilesConfig` and `AudioProperties` replace `StaticFrontendConfig` and `FrontendProperties`.
- Fake Claude: the review mapping matches "Review this {Language} practice conversation" for any language.

Compatible (new optional fields, one new required response field that clients may ignore), so a patch bump.

## 0.3.0 (2026-10-18) — breaking

Every page now runs in the web app, so the bridge for the old study pages goes.

**Removed**
- `GET /api/sync/snapshot`, `PUT /api/sync/{key}` and the `sync` package (`LegacySyncService`, `LegacyFormat`,
  `LegacyKeys`): the temporary bridge that copied the classic pages' browser storage to the database. Data it already
  copied stays in the normal tables.
- `GET /api/settings`, `PUT /api/settings/{key}` and the `settings` package: page preferences, used only by the classic
  pages (the web app keeps its preferences in the browser). Migration `V3__drop_client_setting.sql` drops the table.
- Code only the bridge used: `WordService.findAll/mergeAll`, `WordProgress.replaceIfNewer/setCounts/setNote/getKey`,
  `PracticeService.latest/importAll` and their repository queries. Schemas `StringMap`, `SyncResult`, parameter `StorageKey`.

**Graceful for the old pages:** `nlsync.js` checks `/api/sync/snapshot` first; on 404 it stays offline, so the classic
pages still open and work from browser storage. They just no longer save to the server.

Breaking (endpoints removed), so a minor bump (see the rule at the top).

## 0.2.3 (2026-10-17) — compatible

The listening and conversation pages' fixed material moves to the backend, for the new React pages.

**Added**
- `GET /api/pairs/{source}/{target}/content/listening`: short/long vowel pairs, the numbers 1 to 10 with the usual
  beginner slip and a tip, and the word-order guide (rules, colour-coded examples with a `SentenceRole` per part,
  sentences to build). Records `ListeningDrills`, `VowelPair`, `NumberWord`, `WordOrderGuide`, `WordOrderRule`,
  `WordOrderExample`, `SentencePart`, `SentenceRole`, `WordOrderTask`.
- Content file `content/nl-NL/en-GB/listening.json` (moved from `luisteren.html`).
- `GET /api/pairs/{source}/{target}/content/conversation`: the Gesprek scenes (partner, voice, goal, role, opening
  line), the partner's speaking styles (Textbook, Natural, Like a local) and the learner focus used when marking.
  Records `ConversationGuide`, `ConversationScene`, `TalkStyle`; file `conversation.json` (moved from `gesprek.html`).
  The prompts themselves stay in the web app (`features/conversation/model/prompts.ts`), worded exactly as before
  so the fake Claude's mappings still match.
- `VowelSound.anchor` (optional): an English word with a similar sound ("hut" for a). The listening page plays it
  before the Dutch example so you can compare. Filled in for 17 sounds in `pronunciation.json`.

Compatible: two new endpoints and one new optional field.

## 0.2.2 (2026-10-17) — compatible

The pronunciation page's fixed material moves to the backend too.

**Added**
- `GET /api/pairs/{source}/{target}/content/pronunciation`: practice phrases, verb tables (present and past of
  zijn, hebben, werken) and the vowel guide. One object, not a list, so `CourseContentSource` gained `readOne`.
- Content file `content/nl-NL/en-GB/pronunciation.json` (moved from `uitspraak.html`). A verb row with the wrong
  number of forms is refused when the file is read, like any other broken content.

Compatible: one new endpoint, nothing existing changed.

## 0.2.1 (2026-10-17) — compatible

Course content comes from the backend.

**Added**
- `GET /api/pairs/{source}/{target}/content/word-bank`: the 1,000 most common words, ranked, with their article.
- `GET /api/pairs/{source}/{target}/content/sentences`: example sentences.
- `GET /api/pairs/{source}/{target}/content/dialogues`: listening dialogues with questions, easiest first.
- `PUT /api/pairs/{source}/{target}/words/{id}`: add a word to practise (starts at score 30), or correct one you have.
- `Word.note`: a reminder stored with a word (e.g. "ie, not ei"), now returned.
- Content responses carry an ETag and `Cache-Control: no-cache`; a repeat request with `If-None-Match` gets 304.
- Content files: `src/main/resources/content/nl-NL/en-GB/` (moved from the study pages' `wordbank.js`,
  `sentences.js`, `dialogues.js`, which the classic pages still use for now). See ADR 0006.

**Dependencies**: `spring-boot-starter-cache` (in-memory cache, no extra server).

**Docs**: new `docs/HOW-IT-WORKS.md` (every main call with sequence diagrams and the reasons), ADR 0006, README and GUIDE updated.

Compatible: only additions, no existing call changed, so a patch bump (see the rule at the top).

## 0.2.0 (2026-10-16) — breaking

Multi-language: progress is kept per language pair.

**Breaking**
- All learning routes moved under `/api/pairs/{source}/{target}/…`
  (`/api/words` → `/api/pairs/en-GB/nl-NL/words`; same for `attempts`, `progress`, `conversations`).
- `Word` and `AnswerRequest`: `dutch` → `text`, `english` → `translation`.
- `PracticeMode` values: `DICTEE`, `BEGRIP`, `SPREKEN`, `LUISTER` → `DICTATION`, `COMPREHENSION`, `SPEAKING`, `LISTENING`.
- Milestone names (`levelName`) are now in English.

**Added**
- `GET /api/languages`: supported languages, pairs and the default pair.
- 404 for an unsupported pair, 400 for a badly formed language code, 409 when a conversation id belongs to another pair.

**Unchanged**
- `/api/claude/*`, `/api/settings/*`, `/api/sync/*` (sync writes to the default pair, so the current pages keep working).

**Database**: migration `V2__language_pairs.sql` moves all existing data to `en-GB → nl-NL`.

**Renamed to WordNomad** (project `wordnomad-api`, package `dev.wordnomad.api`, contract `contract/wordnomad-api.yaml`).
Settings moved from `nederlands.*` to `wordnomad.*`; environment variables from `NEDERLANDS_*` to `WORDNOMAD_*`;
and H2 is gone (below).

**Database: PostgreSQL replaces H2** ([ADR 0005](docs/adr/0005-postgresql-everywhere.md)). Locally from `compose.yaml` (Docker),
in tests from Testcontainers. Existing H2 data is not copied: the study pages push their browser data to the new
database the first time the home page opens.

## 0.1.0 (2026-10-16)

First contract-first version: words, practice, progress, conversations, Claude proxy, settings, sync bridge.
