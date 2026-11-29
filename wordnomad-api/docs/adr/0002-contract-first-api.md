# 0002. Write the OpenAPI contract first, generate the Java
Status: accepted · Date: 2026-10-16

## Context
When the API is described by annotations on controllers, the description drifts from what the code actually does, and frontend work waits for backend code to exist.

## Decision
`contract/wordnomad-api.yaml` is the source of truth. `openapi-generator` turns it into interfaces and `*Dto` classes on every build. Controllers implement those interfaces; mappers convert DTOs to our own classes.

## Consequences
- If code and contract disagree, the build fails.
- A frontend (or a mock server) can be built from the contract before the backend exists.
- Two copies of each shape: the generated DTO and our own class, joined by a mapper. More code, but a contract change can't leak into services.
- Generated code lives in `target/`; IntelliJ needs "Generate Sources" before it compiles.
- Breaking changes are now visible in one diff. Once others call this API, check the contract diff in CI and bump `info.version`.
