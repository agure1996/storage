# 0003. Put the language pair in the URL
Status: accepted · Date: 2026-10-16

## Context
The app grew from Dutch-only to multi-language. Progress must be kept per pair (the language you speak → the one you learn). The pair could be remembered on the server as "the current course", or sent with every request.

## Decision
Every learning route is `/api/pairs/{source}/{target}/…`. The server keeps no "current language". Supported languages and pairs come from `application.yml`, checked at start-up by `LanguageCatalog`.

## Consequences
- Two devices can study different languages at once without overwriting each other.
- URLs are self-describing, cacheable and easy to test.
- Adding a language is configuration, not code.
- Every controller method resolves the pair first (`languages.require(source, target)`): a little repetition, kept on purpose so it's visible.
- Bad code → 400 (contract regex); well-formed but unsupported pair → 404.
