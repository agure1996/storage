# 0006. Course content as JSON on the classpath, cached in memory
Status: accepted · Date: 2026-10-17

## Context
The study pages carried their course material (a 1,000-word bank, example sentences, listening dialogues) as
JavaScript files in the frontend. That ties content to a frontend release and would copy it for every language pair.
Course content is the same for every learner of a pair and changes only when someone writes more of it.

## Decision
- Content lives in the backend as JSON files at `content/{target}/{source}/{file}.json` on the classpath
  (today `src/main/resources/content/nl-NL/en-GB/`). Target first: a future content jar holds one target language.
- It is served by contract endpoints under `/api/pairs/{source}/{target}/content/…`.
- `CourseContentService` reads each file once (`@Cacheable`, Spring's simple in-memory cache).
- Responses carry `Cache-Control: no-cache` plus an ETag (`ContentEtagFilter`), so browsers re-download only after a change.
- Interface text ("Start session", "Check") is **not** course content: it stays in the frontend, per interface language.

## Consequences
- Adding a pair's content is adding files, not code. Moving content into its own jar (one Maven dependency per
  language) needs no code change, because only the classpath location matters.
- `CourseContentFilesTest` checks the real files, so a broken edit fails the build.
- No Redis: one server, small read-only data. Redis becomes worth it with several servers that must share a cache,
  or content that changes at runtime. Switching is `spring.cache.type` plus a dependency, not a code change.
- Content changes need a backend restart (the cache holds the old copy until then).
