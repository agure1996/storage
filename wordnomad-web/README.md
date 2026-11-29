# WordNomad Web

The desktop web app for WordNomad, built with React and TypeScript. It talks to the backend, [`wordnomad-api`](../wordnomad-api), through the backend's OpenAPI contract.

Stack: React 19 · TypeScript 5.9 (strict) · Vite 7 · React Router 7 · TanStack Query · openapi-fetch · Vitest + Testing Library + MSW.

---

## Run it

You need **Node.js 22** (`winget install OpenJS.NodeJS.LTS`) and the backend running (`WordNomad.bat`, or `WordNomadApplication` in IntelliJ). Use **Chrome**: its speech recognition (Google's) hears learners far more reliably than Edge's, and `WordNomad.bat` opens the app in Chrome.

```bash
npm install        # once, and whenever package.json changes
npm run dev        # waits for the backend, then opens http://localhost:5173
```

You can start the backend and `npm run dev` at the same time: the frontend waits until the backend's `/actuator/health` says `UP` (up to 5 minutes), then starts Vite and opens the browser. To skip the wait: `npm run dev:now`.

To start both with one click in IntelliJ: *Run → Edit Configurations → + → Compound*, add `WordNomadApplication` and an npm configuration that runs `dev` in this folder.

Vite forwards every `/api/...` call (and `/audio/...`, the recorded voices) to the backend on port 8765, so the browser only talks to one address. To point at another backend: `WORDNOMAD_API=http://host:port npm run dev`.

| Command | What it does |
|---|---|
| `npm run dev` | Wait for the backend, then start the app with instant reload and open the browser |
| `npm run dev:now` | Start the app straight away, without waiting for the backend |
| `npm test` | Run all tests once (`npm run test:watch` to keep them running) |
| `npm run lint` | Check code style and React rules |
| `npm run typecheck` | Type-check everything |
| `npm run build` | Type-check and build the production files into `dist/` |
| `npm run api:generate` | Regenerate the API types from the backend contract |

---

## How it's organised

A standard **feature-based** layout (close to *bulletproof-react*). Imports point one way only:

```
app  →  pages  →  features  →  shared
```

```
src/
├── main.tsx               start-up: appearance, interface text, styles, the flag-emoji font for Windows, then <App />
├── app/                   wiring only: providers (App.tsx), routes (router.tsx), the layout (sidebar, phone menu)
│   └── layout/            AppShell, HearAWord ("type a word to hear it"), navigation.ts (the sidebar's entries)
├── pages/                 one folder per route. A page fetches, handles loading/errors, and lays out features.
│   ├── today/TodayPage.tsx      words/ · practice/ · pronunciation/ · listening/
│   ├── conversation/ConversationPage.tsx      crossword/ · word-search/
│   └── settings/SettingsPage.tsx              microphone and speakers on this computer
├── features/              one folder per domain. Other code imports a feature only from its index.ts.
│   ├── language/          which language pair you're studying (LanguageProvider, useLanguage, usePairPath)
│   ├── content/           course material from the backend: word bank, sentences, dialogues, drills, scenes
│   ├── today/             tonight's session, goals, rhythm
│   ├── practice/ · pronunciation/ · crossword/ · word-search/
│   ├── listening/         dialogues at your level, the quiz, vowel / number / word-order drills
│   ├── conversation/      Gesprek: Claude marks each message and plays the partner (prompts in model/prompts.ts);
│   │                      model/localSpeech.ts picks the scenes and speech profile of the style's dialect
│   ├── settings/          the Settings page: microphone (device, noise suppression, level meter, speech test), speakers
│   └── words/             your words: review round, list, add a word, dictionary, orbit
│       ├── api/           server calls as TanStack Query hooks (queries.ts, mutations.ts)
│       ├── hooks/         stateful logic for the UI (useReviewRound)
│       ├── model/         THE RULES: pure functions and types, no React, no fetch (grading.ts, reviewDeck.ts)
│       ├── ui/            components + their .module.css (ReviewCard.tsx, Dictionary.tsx)
│       └── index.ts       the feature's public API
├── shared/                knows no feature; used by everyone
│   ├── api/               schema.d.ts (GENERATED from the backend contract, never edit), client.ts, errors.ts
│   ├── ui/                the design system: Button, Card, Segmented, ProgressBar, SpeakerButton…
│   ├── i18n/              interface text: i18n.ts, and locales/{language}/{feature}.json
│   ├── lib/               no React: speech (native voices), audioLibrary (recorded voices), speechRecognition
│   │                      (listening to the learner), audioDevices (chosen mic/speakers), audioWake, arabicScript, storage
│   ├── config/            route paths
│   └── styles/            tokens.css (every colour, size, space: Avond/Dag, the looks) and global.css (panels)
└── test/                  test setup, the fake backend (MSW handlers), sample data, render helper
```

### Naming

| What | Style | Example |
|---|---|---|
| Folders | kebab-case | `word-search/` |
| Components (in `ui/`, `pages/`) | PascalCase `.tsx` | `ReviewCard.tsx` |
| Hooks | `use` + camelCase | `useReviewRound.ts` |
| Rules, helpers | camelCase `.ts` | `reviewDeck.ts` |
| Tests | next to the file, `.test.ts(x)` | `reviewDeck.test.ts` |
| Locale folders | BCP-47 | `locales/en-GB/` |

`npm run lint` enforces the import directions (ESLint `no-restricted-imports`) and the names (`scripts/check-names.mjs`,
which also refuses two files whose names differ only by upper/lower case: Windows can't tell them apart).

### Interface text (i18n)

No English is written in components. Text lives in `shared/i18n/locales/en-GB/<feature>.json` (one file per feature,
`common.json` for shared words; a new file also goes in `NAMESPACES` in `i18n.ts` and in `i18next.d.ts`) and is used
with `const { t } = useTranslation('words'); t('review.check')`. Keys are type-checked: a typo doesn't compile.
Text in the language being learnt on purpose (page names, Arabic subtitles, greetings) is not interface text: it lives
in `shared/i18n/flavour.ts`.

- The interface language follows the language you *speak* (the pair's source). Add `locales/nl-NL/` and a Dutch
  speaker learning English gets a Dutch interface; until then everything falls back to `en-GB`.
- Models return facts (`{ kind: 'rescue', count: 4 }`), components turn them into words. That keeps the rules
  testable without any language.
- Course content (words, dialogues) is **not** interface text: it comes from the backend (`features/content`).

### Right-to-left languages and dialects (Arabic)

The page's direction comes from the interface language (your mother tongue, the pair's source), never the course:
`LanguageProvider` sets `<html lang dir>` from it, so an Arabic speaker gets a mirrored app whatever they learn, and an
English speaker learning Arabic gets a left-to-right app with Arabic words in it. Write layout CSS with logical properties
(`margin-inline-start`, `padding-inline-end`, `text-align: var(--align-start)`), never `left`/`right`, so either works. Where text runs the other way from the page,
each block takes its own direction from its words
(`unicode-bidi: plaintext`, global.css), so an English sentence keeps its full stop at its end; course words inside an
English sentence go in a `<bdi lang>` so they keep their order. Text in the language you learn is marked with its
`lang`, and `global.css` writes every `[lang|='ar']` element right to left in Noto Naskh Arabic. So never hard-code
`lang="nl-NL"`: use `useTarget().code`. The on-screen Arabic keyboard stays left to right, like the physical keys.

- `<TargetText>` shows course text the way the learner chose in the sidebar (`<ScriptSettings>`): with or without
  vowel marks, with transliteration, and with the dialect line and its own play button.
- The main form is Khaleeji, Egyptian or MSA (`scriptPrefs.main` + `dialectLocale`). `useTarget().dialect` is the
  chosen dialect; the word bank, sentences and dialogues are fetched with `?dialect=<its locale>`, and its voices
  follow the locale (`audioLibrary`: ar-AE → ar-g / ar-k, ar-EG → ar-e / ar-s).
- `useArabicKeyboard` + `<ArabicKeyboard>` give any answer box Arabic typing on an English keyboard: the physical keys
  type Arabic in the Arabic 101 positions, and an on-screen keyboard (letters, hamza forms, harakat) types at the caret.
  Both do nothing unless the target language is written in Arabic.
- Typed answers are compared with `looseArabic` (no vowel marks, hamza seats on alif ignored), and the dialect form
  counts as right.
- Content a pair doesn't have yet (Arabic: no pronunciation guide or listening drills) answers 404; the page leaves
  those cards out.
- In the sidebar, courses and dialects are flags only (from the backend's `flagEmoji`), with their names as tooltips and
  for screen readers. Windows has no flag emoji, so `main.tsx` adds a small flags-only font there
  (`country-flag-emoji-polyfill`, served by the app).
- Conversation: each speaking style may speak a dialect (`TalkStyle.dialect`). The partner then gets that dialect's
  speech profile in its prompt, speaks in its voices, the scenes on offer are the ones set there (Cairo for Egyptian),
  and "How locals say it" (`LocalsCard`) shows the profile to study from.
- Crossword and word search put each word in the grid by its grid letters (`useGridText`): for Arabic, the main form
  without vowel marks and with plain alif, one letter per square. The grids are mirrored (`dir="rtl"`), so across
  words and word-search lines read right to left; keys type Arabic, and the on-screen keyboard sits under the crossword.

### Rules of thumb

- **Rules go in `model/`** as pure functions (`buildDeck`, `grade`). Components only display. Pure functions are easy to test.
- **Colours and sizes come from `tokens.css`** (`var(--action)`), never hex values in components.
- **Liquid glass on a bento grid.** The page is an aurora (`app/layout/Backdrop.tsx`: two blurred colour fields and your
  weakest words, faint, in Instrument Serif); panels are glass (the `glass` class, `<Card>`, `<Tile>`): translucent, a
  bright inner edge, blur, and in Chromium a slight bend (SVG filter `#wn-bend`). Text always passes AA on glass. This
  overrides tasteskill's default app rules on purpose (see the brief); its `inspect.mjs --app` still runs, and its
  findings about the decorative background words, the third typeface and the large light figures are accepted.
- **Colour means one thing everywhere.** Fading red, words/known blue, tonight orange, level teal, listening green;
  strong is ink, lost is grey. The primary action is an ink pill. Geist for text, JetBrains Mono for figures.
- **The mood** (`shared/lib/moods.ts`): the aurora follows the time of day, the course (Arabic: sand and teal) and the
  course country's holidays (Koningsdag, Sinterklaas, Ramadan, Eid …, data only). Light, dark or auto (system, or
  dark at night) in Settings → Appearance (`shared/lib/appearance.ts`), applied before the first paint. You can also
  pick a palette there (Delft blue, tulip, polder, North Sea; desert dusk, oasis, Nile, souq; lavender, graphite).
- **Photo backgrounds** (`shared/lib/backgrounds.ts`): one 4K photo per course behind the glass (the Netherlands;
  the Gulf; Cairo for Egyptian). It stays put while you work and changes only with the course or dialect. Settings →
  Appearance → Background picks the look (Colours only, Crisp, Soft, Faded, Depth); only the photo changes, never the
  glass. The photos are not in the code: `wordnomad-tools/get_backgrounds.bat` downloads candidates from Commons'
  Featured pictures (originals at least 5000 px wide) into `public/backgrounds/candidates/`; `--pick <slot> <n>` makes
  one the background, with its credit in `credits.json` (shown in the corner and in Settings).
- **Layouts switch with `@container app (…)`, never `@media`.** `#root` is the size container, so a layout follows the
  app's own zoom (Settings → Appearance → Size, CSS `zoom` on `<html>`) as well as the window. A length measured
  against the window divides by `var(--zoom)` (`calc(100vw / var(--zoom))`).
- **Layers:** glass only for panels that scroll with the page; anything that stays put over scrolling content (top
  bar, tab bar, chat composer) is `--chrome`; popups are `--surface-solid`.
- **The microphone is kept warm** on speaking screens (`useRecognition` → `audioDevices.warmMic`): opened in advance
  when permission is already given, so a press starts listening at once; never a Bluetooth call-mode headset.
- **Two languages on every screen.** The interface is in your own language and sets `dir` and `lang`; the course is
  only the material, always in `<bdi lang>`. Never decide direction from the course.
- **All server data goes through `api` and `unwrap`.** Never call `fetch` directly; the types would be lost.
- **Every query key includes the language pair**, so switching language never shows another language's data.
- **Browser storage is only for conveniences** (theme, last chosen pair, a half-done review round). Progress lives on the server.
- **Every error says what to do next.** Use `ErrorState`; never show "Something went wrong" alone.
- **Voices are native.** `speak()` plays the recorded neural voice for the phrase if there is one (served at `/audio`);
  otherwise it asks the server to record it now (`POST /api/speech`, edge-tts, kept for next time); only if that fails
  does the browser's voice for that exact locale (nl-NL) read it, never an English voice reading Dutch. Arabic is
  cleaned first (`spokenArabic`): no case endings or tanween, no comma cutting off a short opening word, because the
  voice garbles both. `generate_audio.py` applies the same rules, so keep the two in step. Recordings play through the
  speakers chosen in Settings. No recording loses its start (`audioWake.ts`): one Web Audio output is opened on the
  first click and never closed, every recording plays through it once fully loaded, the first sound after opening waits
  400 ms for the speakers, and "Keep headphones awake" plays an inaudible signal so Bluetooth headphones don't doze.
- **Listening to the learner** (`speechRecognition.ts`) uses the browser's recogniser in the course language, never
  English: it keeps listening through pauses (stops after ~2 s of silence, or a second press of the mic), keeps only
  guesses in that language (Arabic script for Arabic, no English giveaway words for Dutch) and reports
  `wrong-language` rather than passing English on. It listens to the microphone chosen in Settings where the browser
  allows it; otherwise to the browser's default microphone, which the Settings page shows.

---

## Contract-first, end to end

The backend's `contract/wordnomad-api.yaml` is the single source of truth. When it changes:

1. `npm run api:generate` rewrites `src/shared/api/schema.d.ts`.
2. `npm run typecheck` shows every place in the app that no longer matches.
3. Fix those, update the MSW handlers in `src/test/handlers.ts` if response shapes changed, and run the tests.

---

## Tests

```bash
npm test
```

- **Pure rules** (`plan.test.ts`, `rhythm.test.ts`, `goals.test.ts`, `orbit.test.ts`): exact inputs, exact outputs.
- **Pages** (`TodayPage.test.tsx`): render the page against a fake backend and check what a learner would see, including the error state.

**No test reaches a real server.** `src/test/setup.ts` starts MSW (Mock Service Worker), which answers every request from `src/test/handlers.ts` and fails the test for any request it doesn't know. To test a new endpoint, add a handler; to test an error, override it in the test with `server.use(...)`.

---

## Not done yet

- Every page is ported (Today, Words, Practice, Pronunciation, Listening, Conversation, Crossword, Word search, Settings). `Nederlands/` is an archive: the old sync was removed in API 0.3.0.
- Redesign (liquid glass brief): the shell, the moods, Today and Words are done. The other pages already sit on the
  glass panels and colours; their layouts are next, one at a time (Practice, Pronunciation with the voice-pill mic,
  Listening, Conversation, the games, Settings with squish switches). The rescue session as its own flip-card screen.
- Interface languages besides English (the mother-tongue picker in Settings); the layout is ready for them.
- Arabic pronunciation guide and listening drills (backend content).
- Speech checking on the server (record the clip, transcribe with Whisper or Azure), if the browser's recogniser stays unreliable on some setups.
- Serving: in development the app runs on port 5173. Next step: let the backend serve the built `dist/`, so one process runs everything.
