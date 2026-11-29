# 0007. Further dialects as overlay files
Status: accepted · Date: 2026-10-19

## Context
Arabic is taught as MSA with a spoken dialect beside it. Khaleeji came first and lives in the content files
(`dialect`, `dialectTransliteration` on every word, sentence and line). Adding Egyptian meant a second dialect for the
same words, and there will be others.

## Decision
The first (default) dialect stays in the content files. Every further dialect has one overlay file,
`content/{target}/{source}/dialects/{locale}.json`, keyed by the standard text, listing only the forms that differ.
`?dialect=<locale>` on the word bank, sentences and dialogues lays it over the content, so the response shape never changes.

## Consequences
- Words, ranks, translations and MSA live in one place; a dialect is one file.
- Pages need no dialect logic: they read `dialect` and follow the chosen locale for voices and speech recognition.
- Keys are the standard text, so editing an MSA text breaks its overlay key. `CourseContentFilesTest` and the build
  scripts check every key, so this fails the build instead of silently losing a form.
- Making the default dialect an overlay too would be more uniform; it isn't worth moving Khaleeji until a language
  needs a different default.
