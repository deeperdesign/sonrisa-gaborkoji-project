# API Contract and Documentation

## Status

The implemented demo API is REST-based and uses the current unversioned routes. Swagger/OpenAPI
is the canonical machine-readable documentation generated at runtime:

- Swagger UI: `GET /docs`
- OpenAPI JSON: `GET /openapi.json`

The preliminary `/api/v1` proposal in `docs/architecture/api-outline.md` is not the implemented
contract. Versioning is deferred until a public-client compatibility requirement exists.

## Contract boundary

The API is organized around these resource controller boundaries:

- `HealthController`
- `AuthController`
- `AlertsController`
- `TopicsController`
- `DeliveryController`
- `AdminController`

Request DTOs provide the documented shapes for login, alert, topic, and normalized-event
operations. Service validators remain responsible for domain-specific rules such as strict Slack
webhook hosts, active topics, ownership, and provider-specific constraints.

The API uses:

- HttpOnly cookie authentication for browser sessions.
- Optional Bearer authentication for API tooling.
- Role and ownership checks in the existing guards/services.
- A standardized JSON error filter with status, code, message, and optional details.

## Deferred capabilities

The OpenAPI document does not claim:

- External event polling or a dedicated external `EventSource` adapter.
- A configurable retention policy or fully persisted retry-state policy.
- Exactly-once external provider delivery.

`GET /events/deliveries` is an authenticated SSE stream. It remains separate from the JSON REST
contract and from GraphQL subscriptions.
