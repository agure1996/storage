# Backlog

Things agreed but not started. Newest at the top.

## WordNomad

### Local spend and rate monitoring (big)
Added 2026-11-28. Why: WordNomad can't read the Anthropic account's spend limit (the Admin API isn't available for
individual accounts, and an Admin key on a local server would be a bigger risk than the problem). So the app has to
watch its own spending and call rate properly, locally, instead of the single monthly budget check it has now.

What exists today, to build on:
- Every real call is recorded in `api_usage` (model, purpose, tokens, cost); fake calls aren't (`count-usage: false`).
- A monthly budget (`monthly-budget-usd`, $5) blocks calls once reached; rate limits of 20 checks and 30 Gesprek
  calls a minute (in memory, reset on restart).
- The real hard cap is the spend limit set in the Anthropic console; WordNomad's budget should sit at or below it.

Decided (2026-11-28):
- Monitor the learner's own usage: spend and calls over time, per model and per feature (mark, review, check).
- Keep model prices up to date as part of this: fold in the daily price check below, since every limit depends on
  the prices being right.
- Two limits, like Claude's own: a short window of 4 hours and a monthly one. The 4-hour amount is a slice of the
  monthly budget, so one heavy session can't spend half the month.
- Count both from the `api_usage` table (every real call is already there), so they survive a restart; keep the
  in-memory per-minute limits only as a quick brake against runaway loops.
- Usage shown as a circular progress ring around the user's avatar in the top bar: it shows whichever limit is
  nearest, stays calm until about 80%, and on hover or tap gives the exact figures and when it resets. No pulsing.

Still open:
- Rolling 4-hour window (fairer; Claude works this way) or fixed resets at set times (easier to read).
- Default amounts, and where the user sets them (Settings).
- Warnings before a limit (e.g. 80%) in the pages that call Claude.
- Tests for each limit, the window maths and the ring's states.

### Daily Claude price check (warn only)
Added 2026-11-28. Why: `application.yml` had Sonnet 5.5 at the old $3/$15 instead of $2/$10, so the budget tracker
over-counted Sonnet by 50% without anyone noticing. Anthropic has no pricing API, and prices do change between models.

**Step 1: backend only**
- On startup and every 24 h, download Anthropic's pricing page (the Markdown version of
  `platform.claude.com/docs/en/about-claude/pricing`) and read the row for each model in
  `wordnomad.claude.models`. Watch for dated IDs like `claude-haiku-4-5-20251001` vs the page's "Claude Haiku 4.5".
- Prices match: one INFO line. Prices differ: WARN in the server window naming the model, our price and Anthropic's.
- Page unreachable, redesigned or model missing: say "couldn't check prices"; never report "all fine" by default.
- **Warn only: never rewrite prices automatically.** The user updates `application.yml`.
- `GET /api/claude/prices` returns the last check (time, per-model ok/changed/unknown) in the OpenAPI contract.
- Tests (WireMock, no real network): match, changed price, missing model, unparseable page.

**Step 2: later, if the server window gets missed**
- A banner in Gesprek and Settings when a price has changed or couldn't be checked.

Limit: it only runs while WordNomad is running. That's fine, because prices only matter when calls are made.

## Far future

Ideas agreed as the direction, not planned yet. Pick up after the backlog above.

### Answers that improve with use (a growing database, not a smarter model)
Added 2026-11-29. The LLM itself never learns from use; what it is given can. So keep the data that makes
answers better, and feed it back in. Four layers, in this order:

1. **Learner memory.** Store every marked mistake per learner (type, wrong, right; markings already produce this).
   Put the learner's own recurring weak spots into the prompt instead of today's fixed `learnerFocus` text.
   Cheap (a table and a query), and the biggest gain: answers that know *this* learner.
2. **Server-side cache of exact repeats.** Same text + model + language + dialect = the stored answer, free and
   instant. The browser already does this per session for sentence checks; make it permanent on the server.
   No "semantic" (fuzzy) cache for corrections: "het huis" and "de huis" look alike but need different answers.
   Fuzzy matching only where it's safe, such as grammar-rule explanations.
3. **Anthropic prompt caching.** Cache the long fixed start of each prompt (rules, local-speech profiles) so repeat
   calls cost less. Needs the fixed part first and byte-identical: reorder the templates in
   `resources/prompts/`; `ConversationPromptsTest` will show what changed. Check the minimum cacheable length per
   model first.
4. **Feedback loop.** A thumbs up or down on each correction, stored with the prompt and the answer. Bad ones
   become test cases (checked before any model or prompt change); good ones become examples in the prompt. Later,
   with enough of them: find similar past examples by meaning with pgvector (an extension for the PostgreSQL
   already in use) and include the closest few.

Start with two tables: learner mistakes (1) and rated corrections (4). The rest builds on them.

