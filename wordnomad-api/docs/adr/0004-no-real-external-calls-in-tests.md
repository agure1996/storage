# 0004. Tests never call real external APIs
Status: accepted · Date: 2026-10-16

## Context
The Claude API costs money per call, is slow, and fails when offline or rate-limited. Tests that call it are expensive, flaky, and can leak a key into CI logs.

## Decision
No test reaches a real external API. Several layers enforce it:
1. Service tests mock the `ClaudeClient` interface.
2. HTTP-level tests point the real client at WireMock, a fake server on a random local port.
3. Test settings have no API key and a base URL of `http://127.0.0.1:9` (a closed port).
4. Maven hides `ANTHROPIC_API_KEY` from test runs.
5. `ClaudeTestSafetyIT` fails the build if test settings could reach Anthropic.

## Consequences
- Tests are free, fast and work offline and in CI with no secrets.
- WireMock stubs can drift from the real API. When Anthropic changes its API, update the stubs in `AnthropicClaudeClientTest` from their documentation.
- New external integrations follow the same pattern: an interface in a `client/` package, WireMock tests for the HTTP implementation.
