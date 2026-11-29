# 0005. PostgreSQL everywhere, Testcontainers in tests
Status: accepted · Date: 2026-10-16 · Replaces the H2 default from the first version

## Context
The app started on H2, a Java database in a single file, running in "PostgreSQL mode". It was easy (nothing to install) but only imitates PostgreSQL: SQL features, locking, data types and error codes differ. Tests that pass on H2 can fail in production, and the cloud database will be PostgreSQL.

## Decision
PostgreSQL 17 is the only database:
- **Locally**: in Docker, from `compose.yaml`. IntelliJ runs start it automatically (Spring Boot Docker Compose support); `WordNomad.bat` starts it before the jar.
- **In tests**: Testcontainers starts a throwaway PostgreSQL of the same version (`support/TestDatabase`), wired in by `@ServiceConnection`. Every integration test uses `@IntegrationTest`.
- **In the cloud**: a managed PostgreSQL, configured with `DB_URL`, `DB_USER`, `DB_PASSWORD`.

## Consequences
- Tests exercise the real engine and the real Flyway migrations.
- Docker must be running to start the app locally and to run integration tests (`mvn verify`). Unit tests (`mvn test`) don't need it.
- The first test run downloads the PostgreSQL image (about 100 MB).
- Test settings point the datasource at a closed port, so a misconfigured test fails instead of writing into the local database; `DatabaseTestSafetyIT` checks this.
- Migrations only need to be valid PostgreSQL. V1 and V2 still mention H2 in their comments; they are never edited, because Flyway checksums them.
