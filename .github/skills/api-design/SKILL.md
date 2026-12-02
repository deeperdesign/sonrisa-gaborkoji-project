---
name: api-design
description: Design versioned REST APIs with explicit request and response contracts, validation rules, errors, authorization, and compatibility behavior.
---

# API Design

Use this skill when defining or reviewing an HTTP API consumed by the frontend, integrations, or administrators.

## Workflow

1. Start from user journeys and domain operations, not database tables.
2. Identify resources, ownership, relationships, and allowed state transitions.
3. Choose resource-oriented paths and an explicit versioning strategy.
4. Define each operation's method, path, authentication, authorization, request schema, response schema, status codes, and side effects.
5. Specify required, optional, nullable, bounded, and immutable fields.
6. Define consistent validation and error envelopes with safe, actionable messages.
7. Specify pagination, filtering, sorting, idempotency, concurrency, and retry behavior where relevant.
8. Define behavior for not found, duplicate, conflict, unauthorized, forbidden, rate-limited, and dependency-failure cases.
9. Check that the contract does not expose secrets, internal identifiers unnecessarily, or provider-specific details that should remain behind an adapter.
10. Add example requests and responses for success and representative failures.
11. Review backward-compatibility and migration implications before implementation.

## Outputs

- `artifacts/architecture/contracts.md`
- API schemas or route documentation in the approved project format.
- Contract tests for representative success and failure cases.
- Decision-log entries for versioning or compatibility choices.

Treat the API contract as a shared boundary. If the frontend, backend, and product interpretation disagree, record the conflict and resolve it before implementation.
