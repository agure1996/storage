# 0001. Group code by feature, not by layer
Status: accepted · Date: 2026-10-16

## Context
The usual layout puts all controllers in one folder, all services in another. To change one feature you then edit five folders, and nothing stops one feature reaching into another's internals.

## Decision
One top-level package per feature (`word`, `practice`, `claude` …). Inside it: service, entity, repository and pure rules; the HTTP layer goes in its `api/` subpackage. Shared plumbing goes in `common`.

## Consequences
- A change to a feature usually stays inside one folder.
- Features call each other only through services (e.g. `progress` uses `WordService`, never `WordProgressRepository`).
- If a feature grows big enough, its folder can become its own module or service without untangling it from the rest. This is a modular monolith, not microservices.
