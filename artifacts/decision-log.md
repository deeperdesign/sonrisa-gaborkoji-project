# Decision Log

## D-033 - Harden the Compose deployment boundary

- **Status:** Accepted
- **Decision:** Implement production-hardening findings in the current repository: production JWT validation fails closed, Compose passes an explicit environment mode, the web container serves built assets through nginx, readiness checks verify Redis and SQLite, and demo-user seeding is disabled by default in production unless an explicit bootstrap administrator is configured.
- **Reason:** The user approved addressing deployment safety findings rather than leaving them solely as documentation.
- **Alternatives rejected:** Keeping Vite development mode and a weak JWT fallback would preserve demo convenience but would make the documented deployment path unsafe and obscure dependency failures.
- **Consequences:** Production deployment requires explicit secrets and bootstrap credentials when seeding is enabled; the web container now listens on port 80 internally and Compose maps it to host port 5173.
- **Reversal trigger:** If deployment moves to a managed platform with a separate web server and identity/bootstrap system, the Compose-specific controls can be simplified without weakening fail-closed secret validation.

## D-034 - Defer full event-to-queue outbox atomicity

- **Status:** Accepted; deferred
- **Decision:** Keep the current SQLite delivery-intent plus Redis submission flow for the demo. Queue submission failures are surfaced as `queueFailures`, pending rows remain durable, and startup/duplicate-event recovery requeues them. A transactional outbox and reconciliation worker are not part of this correction cycle.
- **Reason:** The user chose to defer the larger redesign while preserving explicit failure visibility and recoverability.
- **Risk:** A process failure between database writes and queue submission can delay delivery until recovery runs; this is not equivalent to atomic outbox publication.
- **Reversal trigger:** Before multi-instance or production event ingestion, implement an outbox with ownership, retry state, reconciliation metrics, and integration tests.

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

## D-020 — Propose delivery-log management and selectable demo scenarios

- **Status:** Proposed; awaiting user approval
- **Decision:** Add ownership-authorized single-delivery deletion, a visible latest-status timestamp, and an administrator-only selector for controlled deterministic demo-event scenarios.
- **Reason:** The requested UI workflows need explicit API semantics and must preserve delivery authorization, operational reliability, and the existing live-update architecture.
- **Proposed deletion policy:** Soft-delete delivery records from user/admin lists without cancelling provider work or deleting related alerts/events.
- **Proposed timestamp:** Display `updated_at` as the latest delivery status timestamp.
- **Proposed demo scope:** Select among deterministic fixtures for the three approved event categories; do not expose arbitrary event payload entry or recipient impersonation.
- **Open decisions:** Hard versus soft deletion, single versus bulk deletion, the meaning of “what to deliver,” fixture selection, and timestamp label.
- **Approval needed:** Product and architecture approval before implementation.

## D-021 — Keep event ingestion replaceable by API adapters

- **Status:** Confirmed requirement; source-specific design proposed
- **Decision:** Keep deterministic event fixtures behind a normalized event-source boundary so future news, market, or disaster APIs can be connected without changing alert matching or notification delivery.
- **Reason:** The original brief does not identify a live source, but the MVP must not make the fixture format a permanent provider dependency.
- **Current boundary:** Administrator-controlled normalized event ingestion is the reproducible MVP source.
- **Future adapter responsibilities:** Provider authentication, raw payload mapping, polling/webhook behavior, cursors, rate limits, retries, stable source identifiers, and explicit failure reporting.
- **Deferred decisions:** First external provider, polling versus webhook operation, provider-specific contract, and production credential/secret policy.
- **Reversal trigger:** None expected; a selected provider may refine the adapter contract without changing the domain boundary.

## D-022 — Propose database-backed topics and safe source configuration

- **Status:** Proposed; awaiting product and architecture approval
- **Decision:** Replace fixed event-category choices with database-backed topics, expose topic CRUD to administrators, allow topic-linked source configuration, and retain deterministic demo mode when no API URL is configured.
- **Reason:** The requested admin workflow requires editable topic vocabulary while preserving the approved event-source adapter boundary.
- **Recommended milestone:** Persist and validate configuration plus manual/demo operation first; add scheduled polling only after a concrete provider response contract and credential policy are approved.
- **Security constraint:** Credentials must be write-only in the UI, absent from responses/logs/events, and encrypted or stored through an approved secret-management mechanism.
- **Rejected shortcut:** Silently falling back to demo after a configured API failure, because it would falsely imply live source coverage.
- **Approval needed:** Topic deletion/reference policy, credential schemes and storage, normalized API response contract, polling scope, interval bounds, and failure policy.

## D-023 — Approve hard deletion and seeded default topics

- **Status:** Confirmed by user
- **Decision:** Hard deletion is acceptable for the demo project, and the database must seed breaking news, market movement, and natural disaster topics on initial setup.
- **Reason:** The demo does not require archival topic history, while default topics provide a usable starting experience without manual bootstrap.
- **Constraint:** Hard deletion is blocked when alerts reference the topic; it must not silently reassign or delete those alerts.

## D-024 — Approve topic deletion conflict behavior

- **Status:** Confirmed by user
- **Decision:** Permit hard deletion only for topics without referencing alerts. Return an actionable conflict for topics in use.
- **Reason:** This preserves user alerts while keeping the demo project's topic lifecycle simple.

## D-025 — Record notification extensibility review

- **Status:** Review complete; WhatsApp deferred pending provider selection
- **Decision:** Retain the current provider registry and common delivery pipeline for the MVP. Treat provider-specific channel validation, configuration, and frontend channel metadata as the required seams for a future WhatsApp implementation.
- **Reason:** The queue, delivery persistence, idempotency, retry, and event-matching layers are already provider-agnostic. A premature WhatsApp integration would require unapproved transport, credential, opt-in, and message-template decisions.
- **Findings:** `artifacts/reviews/notification-modularity.md`
- **Reversal trigger:** Select a WhatsApp transport and approve its credential, destination, opt-in, template, timeout, retry, and live-integration policy.

## D-026 — Enforce user-owned alert management

- **Status:** Confirmed by user
- **Decision:** Regular users create and manage their own alerts. Administrators do not see the alert creation form or personal alert list, cannot create or delete alerts, and may only enable or disable existing alerts as an operational control.
- **Reason:** The source brief assigns alert setup to users and separates that capability from the administration view. Hiding controls alone is insufficient, so the API enforces the same boundary.
- **Evidence:** `artifacts/reviews/role-workflow-audit.md`

## D-027 — Scope delivery-history clearing to the viewer

- **Status:** Confirmed by user
- **Decision:** “Delete delivery history” hides all currently visible delivery records only for the requesting user or administrator. It does not delete shared delivery records, cancel queued work, or affect the other audience's history.
- **Reason:** Delivery records are shared operational evidence, while each audience needs independent history visibility.
- **Implementation:** Persist `(delivery_id, viewer_key)` history-hidden markers and filter them from the corresponding list query.
- **Reversal trigger:** A future retention or compliance policy requiring physical deletion of delivery records.

## D-028 — Record backend quality review findings

- **Status:** Conditional MVP approval
- **Decision:** Retain the current modular-monolith structure for the challenge, while treating durable queue recovery, runtime normalized-event validation, and deeper worker retry tests as required hardening before production use.
- **Reason:** Core service boundaries, authorization, idempotency, and provider abstraction are sound, but failure recovery and API boundary coverage are not yet strong enough for production claims.
- **Evidence:** `artifacts/reviews/backend-quality.md`

## D-029 — Preserve editable topic source configuration

- **Status:** Confirmed by frontend review
- **Decision:** Return the configured topic API URL to administrator-only topic projections so editing a topic preserves its source configuration unless the administrator explicitly clears it. Credentials remain write-only and excluded from all projections.
- **Reason:** The frontend previously initialized the API URL as empty when selecting an existing topic, so saving unrelated metadata could silently switch the topic to demo mode.
- **Evidence:** `artifacts/reviews/frontend-quality.md`

## D-030 — Implement operational inspection views

- **Status:** Confirmed and implemented
- **Decision:** Provide administrator-only read-only views for users, alerts, processed events, matches, and delivery summaries, with destinations redacted in administrative alert projections.
- **Reason:** The challenge requires operational transparency without exposing notification secrets or granting unrestricted control-plane behavior.
- **Evidence:** `apps/api/src/admin/admin-inspection.service.ts`, `apps/web/src/components/AdminInspection.tsx`, `apps/api/test/admin-inspection.service.spec.ts`.

## D-031 — Implement user alert lifecycle and structured criteria UI

- **Status:** Confirmed and implemented
- **Decision:** Users can edit, enable/disable, and remove their own alerts; alert forms support multiple email/Slack channels and explicit keyword, location, severity, symbol, and percentage-change criteria.
- **Reason:** The backend already supported lifecycle updates, while the frontend lacked the controls needed to demonstrate the approved alert workflow.
- **Constraint:** Criteria are submitted as explicit structured fields; no natural-language interpretation is introduced.
- **Evidence:** `apps/web/src/components/AlertForm.tsx`, `apps/web/src/components/AlertList.tsx`, `apps/web/test/alert-service.test.ts`.

## D-032 — Defer retention/retry policy refinement and explicit EventSource adapter

- **Status:** Confirmed deferred
- **Decision:** Do not expand this milestone to implement a new retention policy, explicit persisted retry state, or a separate EventSource adapter interface. Keep normalized-event ingestion and current queue recovery behavior.
- **Reason:** These changes would expand infrastructure and lifecycle scope beyond the validated MVP while the current implementation already provides deterministic ingestion and bounded provider handling.
- **Reversal trigger:** A production retention/compliance requirement, a selected external event provider, or a need for scheduled source orchestration.

## D-033 — Document the current REST API with OpenAPI

- **Status:** Confirmed and implemented
- **Decision:** Use NestJS Swagger/OpenAPI to document the existing unversioned REST routes. Keep the current frontend/API paths unchanged and expose Swagger UI at `/docs` and the machine-readable contract at `/openapi.json`.
- **Reason:** The application already uses REST, cookie authentication, and a separate SSE stream. OpenAPI adds an interoperable contract without introducing a second runtime API model.
- **Alternatives rejected:** GraphQL would require resolvers, a new schema and client model, duplicated authorization, and a separate live-update design.
- **Constraint:** The preliminary `/api/v1` outline remains non-canonical until versioning is explicitly approved. External polling and deferred retention/retry behavior must not be represented as implemented capabilities.
- **Evidence:** `docs/architecture/api-contract.md`, `apps/api/src/main.ts`, resource controllers, and `artifacts/reviews/api-documentation-investigation-2026-12-02.md`.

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

## D-013 — Propose an HttpOnly cookie browser session

- **Status:** Proposed; awaiting implementation approval
- **Decision:** Persist the existing short-lived JWT in an HttpOnly, SameSite=Lax cookie. Restore the browser session through `GET /me`, clear it through `POST /auth/logout`, and remove browser-readable token state.
- **Reason:** The current in-memory frontend token is lost on refresh. A cookie solves persistence while preserving the approved JWT architecture and avoiding local-storage token exposure or a new session store.
- **Alternatives rejected:** Opaque Redis-backed sessions add infrastructure and lifecycle scope; local/session storage exposes the token to JavaScript.
- **Validation needed:** Cookie attributes, credentialed CORS, session restore, logout, invalid/expired cookies, CSRF/origin controls, and unchanged role/ownership behavior.
- **Approval needed:** Cookie lifetime, SameSite/Secure policy, logout contract, and origin validation behavior.

## D-014 — Approve two-hour authentication cookie lifetime

- **Status:** Confirmed by user
- **Decision:** Use a two-hour browser authentication cookie lifetime, matching the existing JWT expiry.
- **Reason:** Preserves the current security boundary without introducing refresh-token complexity.

## D-015 — Approve authentication cookie security attributes

- **Status:** Confirmed by user
- **Decision:** Use an HttpOnly cookie with SameSite=Lax and Path=/; use Secure=false only for local HTTP development and Secure=true for HTTPS production; restrict credentialed CORS to an explicit frontend origin.
- **Reason:** Prevents browser JavaScript token access while keeping local Docker development functional and avoiding wildcard credentialed CORS.

## D-016 — Approve cookie-session logout contract

- **Status:** Confirmed by user
- **Decision:** Add `POST /auth/logout`, clear the authentication cookie, return `{ "status": "signed_out" }`, and clear frontend session state. The endpoint is safe when no cookie exists.
- **Reason:** Provides an explicit, idempotent browser logout flow without exposing token state.

## D-017 — Approve origin validation for cookie authentication

- **Status:** Confirmed by user
- **Decision:** Configure an explicit frontend origin, enable credentialed CORS for that origin, and reject state-changing browser requests with a mismatched `Origin`. Requests without an `Origin` remain available for local API tooling.
- **Reason:** Cookie authentication requires an explicit cross-origin policy and basic CSRF resistance without adding a separate token mechanism to the MVP.
- **Constraint:** A future `SameSite=None` deployment requires a dedicated CSRF-token design.

## D-018 — Propose SSE delivery updates

- **Status:** Proposed; awaiting user approval
- **Decision:** Use authenticated SSE for delivery status notifications, backed by a transport-neutral in-process publisher. The frontend refreshes only delivery history; REST remains authoritative.
- **Reason:** The requirement is one-way server-to-browser status delivery. SSE is smaller and more maintainable than WebSockets for this MVP while preserving a future adapter seam.
- **Alternatives rejected:** Polling-only is simpler but less live and less efficient; WebSockets add bidirectional infrastructure not justified by the current scope.
- **Validation needed:** User isolation, persistence-before-publish, reconnect/cleanup, logout, fallback polling, and no full-page refresh.

## D-019 — Approve live delivery update design

- **Status:** Confirmed by user
- **Decision:** Approve SSE as the MVP transport, keep REST delivery history authoritative, use an in-process publisher for the single API instance, and use bounded polling fallback when SSE is unavailable.
- **Reason:** This satisfies live delivery updates with the smallest maintainable architecture and preserves a future WebSocket adapter seam.

## D-009 — Use bounded operational administration

- **Status:** Confirmed by user direction
- **Decision:** Administrators may inspect users, alerts, events, matches, and delivery activity, and may safely enable/disable alerts. Secret access, arbitrary impersonation, unrestricted user deletion, and bulk destructive operations are excluded.
- **Reason:** The admin view must be useful for investigation without becoming an unrestricted control plane.
- **Constraint:** Retry actions remain subject to the separate retry-policy decision and must be bounded and auditable.
