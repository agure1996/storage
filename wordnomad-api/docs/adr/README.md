# Architecture decision records

One short file per big decision: what we chose, why, and what it costs. Read them before changing something that looks odd; there is probably a reason.

| # | Decision |
|---|---|
| [0001](0001-package-by-feature.md) | Group code by feature, not by layer |
| [0002](0002-contract-first-api.md) | Write the OpenAPI contract first, generate the Java |
| [0003](0003-language-pair-in-the-url.md) | Put the language pair in the URL |
| [0004](0004-no-real-external-calls-in-tests.md) | Tests never call real external APIs |
| [0005](0005-postgresql-everywhere.md) | PostgreSQL everywhere, Testcontainers in tests |
| [0006](0006-course-content-from-the-classpath.md) | Course content as JSON on the classpath, cached in memory |
| [0007](0007-dialects-as-overlay-files.md) | Further dialects as overlay files keyed by the standard text |

**Adding one:** copy the newest file, give it the next number, keep it under a page. Never rewrite an old decision; write a new one that says "replaces 000X".

Template:

```markdown
# 000X. Title in a few words
Status: accepted · Date: YYYY-MM-DD

## Context
What problem or pressure made us decide something.

## Decision
What we do, in one or two sentences.

## Consequences
What gets easier, what gets harder, what we must watch.
```
