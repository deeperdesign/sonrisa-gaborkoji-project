# Architecture Proposal

**Status:** Technology direction approved; modular-monolith architecture remains a proposed recommendation pending explicit implementation authorization.

## Architectural goals

- Demonstrate the complete alert lifecycle within a 24-hour challenge.
- Keep event matching independent from notification providers.
- Apply focused object-oriented/SOLID boundaries where they reduce coupling, especially around provider registration and delivery.
- Make failures, duplicates, authorization, and validation observable.
- Allow future channels without changing core alert evaluation.
- Prefer a small, testable design over production-scale infrastructure.
- Support deterministic local execution without external credentials.

## Alternative 1: Modular monolith

One deployable application contains API, domain services, persistence, event intake, provider adapters, and user/admin views. Modules communicate through explicit interfaces. A relational database stores alerts, events, delivery work, and attempts.

**Advantages**

- Lowest operational and integration complexity.
- Easy end-to-end testing and local demonstration.
- One transaction boundary can protect idempotent delivery creation.
- Clear module seams still support future extraction.

**Disadvantages**

- Event intake and delivery compete for the same process/resources.
- Scaling individual responsibilities independently is limited.
- A synchronous first implementation could delay API responses if providers are slow.

## Alternative 2: Distributed services and event bus

Separate alert API, event-ingestion service, matching service, notification service, and admin API, connected through a durable event bus.

**Advantages**

- Independent scaling and failure isolation.
- Natural asynchronous processing and retry semantics.
- More suitable for high event volume and many providers.

**Disadvantages**

- Considerably more infrastructure and failure modes.
- Harder to demonstrate and validate within 24 hours.
- Requires distributed tracing, message contracts, deployment configuration, and operational work not justified by the brief.

## Recommendation

Use **Alternative 1, a modular monolith**, with explicit module boundaries and provider interfaces. This is a proposed architecture, not an approved technology choice. It satisfies the challenge’s core lifecycle while preserving seams for later extraction if scale or reliability requirements justify it.

## Approved technology direction

- **Backend:** TypeScript with NestJS.
- **Frontend:** React with Vite.
- **Primary database:** SQLite for the MVP.
- **Local orchestration:** Docker and Docker Compose.
- **Redis:** Used as the background notification job queue and for bounded ephemeral coordination; it is not the durable domain-data source.

This selection is appropriate for the challenge because it keeps one language across the application, supports modular dependency-injection-friendly boundaries, and provides a reproducible local environment. SQLite avoids requiring a separate database service while Docker Compose makes the application and Redis setup repeatable.

Redis must not become a second source of truth for durable domain data. Users, alerts, events, matches, deliveries, and audit-relevant records remain persisted in SQLite.

## Alert-condition semantics confirmed

Alert evaluation uses one selected category plus explicit criteria combined with AND semantics. Text matching is case-insensitive; location, severity, and market threshold matching operate on normalized event fields. The MVP excludes natural-language interpretation and hidden importance scoring.

## Backend structure

Suggested logical modules:

- **Identity and authorization:** user identity, role checks, ownership checks.
- **Alert management:** alert definitions, channel configurations, lifecycle validation.
- **Event intake:** normalized event validation and source adapter boundary.
- **Rule evaluation:** pure matching logic and explainable match result.
- **Notification orchestration:** idempotent delivery creation, provider selection, attempt state.
- **Provider adapters:** email and Slack implementations of one delivery contract.
- **Administration:** authorized operational queries and bounded management actions.
- **Persistence:** repositories/transactions for domain state and delivery history.

The technology language/framework is intentionally not selected here. The human approval gate should compare candidate stacks against local development speed, type safety, testing support, database maturity, and available expertise.

## Processing flow

1. An authenticated user creates or updates an alert.
2. An event source adapter submits a normalized event.
3. Event intake validates and persists the event using a stable external/event identifier.
4. Rule evaluation selects enabled, authorized alert definitions and returns match reasons.
5. Notification orchestration creates unique delivery records keyed by event, alert, and channel.
6. Each provider adapter attempts delivery and records a result.
7. Admin queries expose status and safe diagnostic information.

Notification dispatch runs through a Redis-backed background job queue. SQLite remains the source of truth for delivery records and idempotency. A failure in one provider job must be isolated so other selected providers continue independently.

## Database proposal

A relational database is recommended conceptually because the MVP needs constraints, ownership relationships, uniqueness for idempotency, and queryable operational history. SQLite is the approved MVP database; migration or production-scale deployment remains out of scope.

Core tables/entities:

- `users`
- `alerts`
- `alert_channels`
- `events`
- `alert_matches`
- `notification_deliveries`
- `delivery_attempts`
- optional `audit_entries`

Important constraints:

- Users own alerts and channel configurations.
- Alerts reference an explicit category and structured condition.
- Delivery uniqueness prevents duplicate work for the same event, alert, and channel.
- Provider secrets are stored outside ordinary response projections and never logged.

## Notification architecture

Define a provider interface conceptually equivalent to:

```text
NotificationProvider
  provider_type()
  validate_destination(configuration)
  deliver(message, destination)
```

The core orchestration layer knows only provider type, destination reference, message envelope, idempotency key, and result. It does not know Slack payload details or email transport details.

- `EmailProvider` maps the message envelope to email delivery.
- `SlackProvider` maps the message envelope to Slack delivery.
- Future providers implement the same contract and register themselves.

Provider errors are normalized into safe failure statuses with provider-specific diagnostic metadata kept out of user-facing responses. Adding a provider should not change rule evaluation or alert entity logic.

Local deterministic mode is the default and records attempts/results without external network calls. Optional live integrations are enabled by environment variables, validated at startup, and must never be described as verified without a successful credentialed integration test.

Normalized delivery results include status, provider type, timestamp, safe error details, and an external message ID when available.

The design should apply SOLID principles pragmatically:

- Single responsibility: matching, orchestration, and provider transport remain separate.
- Open/closed: new providers implement the contract rather than requiring changes to matching rules.
- Liskov substitution: every provider returns the documented delivery result semantics.
- Interface segregation: providers expose only the operations needed for validation and delivery.
- Dependency inversion: orchestration depends on the provider abstraction, not concrete email or Slack clients.

These principles guide module boundaries; they do not justify a large framework or abstraction hierarchy.

## Event ingestion alternatives

| Approach | Benefits | Costs | Recommendation |
|---|---|---|---|
| Deterministic fixture/manual endpoint | Fast, reproducible, no credentials, ideal for acceptance tests | Not representative of live provider operations | **MVP recommendation** |
| Scheduled polling | Familiar for external APIs and easy to reason about | Credentials, rate limits, scheduling, duplicate handling, source-specific parsing | Defer until a source is approved |
| Webhooks | Low latency and source-driven | Public endpoint security, signature validation, provider setup, retries | Defer until a source is approved |
| Direct external API integrations | Demonstrates realism | Provider contracts, costs, reliability, legal/data concerns, unstable tests | Do not make a Must-have |

All approaches should enter through an `EventSource` boundary and produce the same normalized event shape.

## Frontend

User screens:

- Sign-in or demo identity selection.
- Alert list.
- Create/edit alert form.
- Alert detail with channels and recent delivery outcomes.
- Destination validation and clear error states.

Admin screens:

- Overview of users and alert counts.
- Event intake and matching activity.
- Delivery status and failure details.
- Alert/user inspection and bounded enable/disable controls.
- Bounded retry actions only if the retry policy is approved and the action is auditable.

Administrators cannot read provider secrets, arbitrarily impersonate users, delete users without a separately approved policy, or perform unrestricted bulk destructive actions.
- Bounded retry actions only if the retry policy is approved and the action is auditable.

Administrators cannot read provider secrets, arbitrarily impersonate users, delete users without a separately approved policy, or perform unrestricted bulk destructive actions.

The frontend must not be the only authorization boundary; the backend must enforce ownership and administrator permissions.

## Security

- Authenticate requests using short-lived signed JWTs issued after local credential verification.
- Keep JWT signing secrets in environment/configuration and never in source, fixtures, or logs.
- Prefer an HTTP-only secure cookie transport for browser sessions if compatible with the selected API flow; do not store tokens in browser local storage without explicit approval.
- Enforce role and ownership checks server-side.
- Validate all alert, event, destination, and query input.
- Treat provider credentials as secrets managed through environment/configuration, not source or fixtures.
- Redact secrets and sensitive destinations from logs and admin responses.
- Validate webhook signatures if webhooks are later introduced.
- Avoid exposing whether another user’s resource exists where the authorization policy requires concealment.
- Apply safe limits to event payloads, query pagination, and provider retry attempts.

## Deployment and operations

- Provide one documented local startup path through Docker Compose.
- Use structured logs with correlation/event/delivery identifiers and no secrets.
- Persist delivery status and safe failure reason.
- Make configuration explicit and fail clearly for invalid required configuration.
- Keep provider integrations replaceable by deterministic test doubles.
- Document which behaviors are simulated versus live.

## Implementation constraints confirmed

- JWT authentication with `user` and `admin` roles.
- Deterministic mock event source behind an `EventSource` interface.
- Structured AND alert conditions.
- Bounded operational administration.
- Modular queued providers with local deterministic mode by default and optional live integrations.
- Three-attempt transient-only retry policy, durable idempotency, configurable 30-day retention default, and soft-delete alert semantics.

## Remaining implementation gate

The technology stack, database, authentication, event-source strategy, alert semantics, administration, provider depth, and retry/deletion policies have been approved. The project still requires an explicit instruction to begin implementation.
