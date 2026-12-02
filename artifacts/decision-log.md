# Decision Log

## D-001 — Begin with a discovery baseline

- **Status:** Accepted
- **Decision:** Do not implement application code until the brief is decomposed into scope, assumptions, acceptance criteria, and a first vertical slice.
- **Reason:** The assignment evaluates reasoning and course correction as heavily as the finished product.
- **Evidence:** Original challenge brief requires a plan before building and transparent process artifacts.
- **Reversal trigger:** None; later milestones may refine the baseline without bypassing it.

## D-002 — Separate event intake from notification delivery

- **Status:** Proposed
- **Decision:** Treat event intake, rule evaluation, notification orchestration, and channel delivery as separate concerns.
- **Reason:** This supports testability and future notification channels without coupling domain rules to provider APIs.
- **Alternatives rejected:** A single provider-specific notification flow would make future channels and failure behavior harder to reason about.
- **Validation needed:** Architecture contract and adapter tests.

## D-003 — Use deterministic external boundaries for the first slice

- **Status:** Proposed
- **Decision:** Use normalized fixtures and test doubles unless real provider credentials and executable integration checks are available.
- **Reason:** A provider name in configuration is not evidence that an integration works.
- **Validation needed:** Reproducible adapter contract tests and an explicit integration-status note.

## D-004 — Keep the MVP working and provider-extensible

- **Status:** Confirmed by user direction
- **Decision:** The final MVP must be a runnable working solution, kept intentionally focused, with notification providers isolated behind modular object-oriented/SOLID-friendly boundaries so additional providers can be added beyond email and Slack.
- **Reason:** The assignment requires taking the brief to a working implementation, while provider extensibility is an explicit product requirement.
- **Constraint:** Avoid speculative abstractions; modularity must serve a demonstrable end-to-end lifecycle.

## D-005 — Use the approved TypeScript containerized stack

- **Status:** Confirmed by user direction
- **Decision:** Use TypeScript with NestJS, React/Vite, SQLite, Docker Compose, and Redis.
- **Reason:** The stack supports the requested modular OOP/SOLID provider architecture, one-language development, and reproducible local setup within the challenge timeframe.
- **Constraint:** SQLite remains the durable domain store; Redis must have an explicit bounded role and must not become a second source of truth.

## D-006 — Use JWT authentication with user and admin roles

- **Status:** Confirmed by user direction
- **Decision:** Authenticate local users with signed JWTs and authorize `user` and `admin` roles server-side, including resource ownership checks.
- **Reason:** JWT adds manageable complexity while providing a real working authentication boundary without an external identity provider.
- **Constraint:** Signing secrets must be configured securely. Token lifetime, transport, refresh, and revocation behavior must be documented and kept within MVP scope.

## D-007 — Use a deterministic mock event provider for the MVP

- **Status:** Confirmed by user direction
- **Decision:** Use a deterministic mock event provider behind an `EventSource` interface; no live external event source is required for the MVP.
- **Reason:** The complete downstream lifecycle can be implemented and validated without unsupported provider assumptions or credentials.
- **Constraint:** The mock must produce normalized events for the approved categories and remain replaceable by future source adapters.

## D-008 — Use structured AND alert conditions

- **Status:** Confirmed by user direction
- **Decision:** Alerts select one category and evaluate explicit criteria with AND semantics, including keyword, location/region, severity, and category-specific market threshold criteria as applicable.
- **Reason:** Deterministic structured conditions are explainable and testable within the MVP.
- **Constraint:** No natural-language interpretation or hidden importance score.

## D-009 — Use bounded operational administration

- **Status:** Confirmed by user direction
- **Decision:** Administrators may inspect users, alerts, events, matches, and delivery activity, and may safely enable/disable alerts. Secret access, arbitrary impersonation, unrestricted user deletion, and bulk destructive operations are excluded.
- **Reason:** The admin view must be useful for investigation without becoming an unrestricted control plane.
- **Constraint:** Retry actions remain subject to the separate retry-policy decision and must be bounded and auditable.

## D-010 — Use queued modular providers with local mode by default

- **Status:** Confirmed by user direction
- **Decision:** Use a common `NotificationProvider` interface with separate email and Slack implementations, local deterministic mode by default, optional environment-enabled live integrations, normalized delivery results, Redis-backed background jobs, isolated provider failures, retries, idempotency keys, startup configuration validation, and secret-safe logging/responses.
- **Reason:** This delivers a working, testable system while keeping provider-specific behavior replaceable and preventing one provider failure from blocking another.
- **Constraint:** Live delivery is not considered verified without a successful real-credential integration test.

## D-011 — Use bounded retries, retention, and soft deletion

- **Status:** Confirmed by user direction
- **Decision:** Retry transient provider failures up to three attempts with bounded backoff, reuse durable idempotency keys, retain operational history for a configurable 30-day default, soft-delete alerts, exclude admin user deletion from the MVP, and redact/remove destinations on alert deletion.
- **Reason:** This provides reliable, inspectable behavior without unbounded external calls or destruction of useful evidence.
- **Constraint:** Exactly-once external delivery is not claimed.

## D-012 — Authorize MVP implementation

- **Status:** Confirmed by user direction
- **Decision:** Begin implementation using the approved TypeScript/NestJS/React/Vite/SQLite/Docker Compose/Redis modular-monolith direction and approved MVP policies.
- **Reason:** The discovery gates are resolved and the user explicitly authorized proceeding after the open-question audit.
- **Constraint:** Non-blocking implementation details must remain documented and must not silently expand scope.

## D-009 — Use bounded operational administration

- **Status:** Confirmed by user direction
- **Decision:** Administrators may inspect users, alerts, events, matches, and delivery activity, and may safely enable/disable alerts. Secret access, arbitrary impersonation, unrestricted user deletion, and bulk destructive operations are excluded.
- **Reason:** The admin view must be useful for investigation without becoming an unrestricted control plane.
- **Constraint:** Retry actions remain subject to the separate retry-policy decision and must be bounded and auditable.
