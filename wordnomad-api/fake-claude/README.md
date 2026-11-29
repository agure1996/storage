# Fake Claude (local, free)

A stand-in for the Anthropic API, so you can use and develop the whole app without spending money.
It is [WireMock](https://wiremock.org) with files that copy how the real API behaves:

- **Same requests accepted and refused.** No or empty `x-api-key` gives 401, no `anthropic-version` header gives 400,
  a model the app doesn't use gives 404, a missing `max_tokens` gives 400. The error bodies use Anthropic's format.
- **Same reply envelope.** `id`, `type`, `role`, `model`, `content[].text`, `stop_reason` and `usage` token counts
  (roughly 4 characters per token for input). Replies take 0.6 to 1.6 seconds, like the real thing.
- **The JSON the Gesprek page asks for.** Marking (`feedback`, `reply`, `ended`) and the end-of-chat review
  (`headline`, `summary`, `goalMet`, `level`, `strengths`, `patterns`).

## Start it

```bash
WordNomad.bat fake                                # database + fake Claude + the app, in one go
# or by hand:
docker compose --profile fake-claude up -d        # fake Claude on http://localhost:8089
java -jar target/wordnomad-api.jar --spring.profiles.active=fake-claude
```

From IntelliJ: put `fake-claude` in the run configuration's *Active profiles*. Spring starts the fake for you.

The `fake-claude` profile points the app at port 8089 with a dummy key and sets prices to zero, so fake chats don't
count toward your monthly budget. Your real `ANTHROPIC_API_KEY` is never sent while it's on.

## What it does with your messages

It's a script, not a model, but it never makes things up about what you wrote:

| You send | Fake Claude answers |
|---|---|
| Correct-looking Dutch | score 5, no issues, your sentence back as "corrected" |
| Typed and starting with a lower-case letter | score 4, one "capital" issue (ignored for spoken messages, like the real prompt says) |
| English words (the, want, please, how do you say …) | score 0, the Dutch you need for that scene |
| Message 6 or later | the partner says goodbye and `ended` is true |

Each scene (café, intro, work, doctor, weekend) has its own partner lines, in `mappings/3x-mark-<scene>.json`.

**Test the error handling:** put `[fake:429]` in a message for a rate-limit error, or `[fake:529]` for "overloaded".

## Files

```
fake-claude/
├── mappings/          one file per behaviour; lower "priority" numbers are checked first
│   ├── 01..04-*.json  requests the real API refuses
│   ├── 10, 11-*.json  errors you can trigger on purpose
│   ├── 20-review.json the end-of-conversation review
│   ├── 30..34-*.json  marking + partner replies, one per Gesprek scene
│   └── 99-fallback.json any other prompt: a short Dutch reply
└── __files/           the reply templates (Handlebars), shared by the mappings
```

`FakeClaudeMappingsTest` calls these files with the app's real HTTP client on every build, so a broken mapping
fails the build instead of the page.

Adding a scene: copy a `3x-mark-*.json`, change the partner name it matches and its lines.
Adding a new kind of prompt: add a mapping that matches a phrase only that prompt contains, and a template in
`__files/` that returns the JSON the page expects.
