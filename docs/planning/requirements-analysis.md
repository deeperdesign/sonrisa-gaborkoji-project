# Requirements Analysis

**Status:** Discovery proposal; not approved for implementation.

## A. Explicit requirements

The original brief explicitly requests:

- Users can set up alerts.
- Alerts notify users when something important happens in the world.
- Relevant event categories include breaking news, market movements, and natural disasters.
- Notifications work through email and Slack.
- The notification design is flexible enough to add more channels later.
- An administration view is required.
- The solution must be taken from ambiguity to a working implementation.
- A plan, working artifacts, prompt history, decisions, validation, and milestone evidence must be visible in the repository.

The brief explicitly permits any technology, language, or framework. It does not prescribe a stack, provider, data source, event schema, UI, or operational model.

## B. Implicit requirements

These are not confirmed business requirements. They are capabilities likely needed to make the explicit brief functional.

| Potential requirement | Why it may be needed |
|---|---|
| Persist alert definitions | Users cannot manage or reliably reuse alerts if rules exist only in transient request state. |
| Define a machine-evaluable alert condition | “Important” must become a testable matching rule rather than an opaque promise. |
| Normalize incoming events | Different event categories and future sources need a common evaluation shape. |
| Associate alerts and delivery destinations with users | The system must know who receives a matching notification and enforce ownership. |
| Record event-processing and delivery outcomes | Users and administrators need evidence of what happened, especially after failures. |
| Prevent duplicate deliveries | Repeated source events or retries should not spam users. |
| Validate and authorize administration actions | An admin view without access control would be unsafe and incomplete. |
| Manage provider credentials securely | Slack and email integrations require secrets or sensitive destination configuration. |
| Expose failure and retry state | A failed delivery must not look successful and must be diagnosable. |
| Provide a deterministic local/demo path | The challenge has no supplied providers, credentials, or source contracts. |

## C. Assumptions

| ID | Description | Reasoning | Impact if incorrect | Confidence |
|---|---|---|---|---|
| AS-01 | The MVP may use normalized deterministic event fixtures or a manual event-ingestion endpoint. | The brief names categories but supplies no source APIs or credentials. | A real provider integration would change ingestion, operations, and testing scope. | High |
| AS-02 | Alert conditions will use explicit structured fields such as category, keywords, geography, severity, or threshold rather than natural-language interpretation. | Structured rules are explainable and testable within 24 hours. | A natural-language rule engine would require substantially different product and technical work. | High |
| AS-03 | A user may create multiple independent alerts. | “Set up alerts” is plural in meaning and independent alert lifecycle management is expected. | A single-alert limitation would constrain the core product model. | Medium |
| AS-04 | Email and Slack can be demonstrated through deterministic providers/test doubles if live credentials are unavailable. | A configured provider is not evidence of a working external integration. | Live delivery verification would require credentials, provider setup, and potentially approval. | High |
| AS-05 | At-least-once event intake with idempotent delivery creation is preferable to silently dropping repeated events. | Retries and repeated source events are normal integration conditions. | Exactly-once guarantees would require stronger infrastructure and provider support. | Medium |
| AS-06 | The admin view initially needs operational visibility and bounded management, not unrestricted system control. | The brief requests an admin view but defines no administrative powers. | Broader administration changes authorization and audit requirements. | Medium |
| AS-07 | A simple demonstrable authentication model is acceptable for the MVP. | No identity provider, organization model, or SSO requirement is supplied. | Production-grade identity would add integration and security scope. | Low |
| AS-08 | Notification dispatch can be represented as persisted delivery work and attempts without introducing a distributed queue. | A modular monolith is easier to validate in the challenge timeframe. | Higher scale or strict asynchronous guarantees would require a worker/queue design. | Medium |

No assumption above is a confirmed product requirement. Each remains open until approved or validated through implementation evidence.

## Resolution update

The subsequent approval sequence resolved the major gates as follows:

- MVP: working, focused end-to-end solution with modular provider architecture.
- Technology: TypeScript, NestJS, React/Vite, SQLite, Docker Compose, and Redis.
- Authentication: JWT with `user` and `admin` roles.
- Event source: deterministic mock provider behind `EventSource`.
- Alert conditions: structured category plus explicit criteria combined with AND semantics.
- Administration: bounded operational access.
- Providers: queued modular adapters, local deterministic mode by default, optional live configuration.
- Operations: three-attempt transient-only retry, durable idempotency, configurable 30-day default retention, and soft deletion.

The modular-monolith recommendation remains proposed and should be treated as the default implementation shape unless the final implementation authorization changes it.

## D. Open questions

Questions are prioritized by their ability to cause rework.

| Priority | Question | Why it matters | Reasonable default to enable progress |
|---|---|---|---|
| P0 | What constitutes an “important” event? | Determines the rule model, UI, event schema, and matching tests. | Let users match explicit normalized fields: category plus optional keywords, geography, severity, or numeric threshold. Do not infer importance with an opaque score. |
| P0 | Where does event data come from? | Determines ingestion protocol, credentials, scheduling, reliability, and operations. | Use deterministic fixtures/manual ingestion behind an `EventSource` boundary for MVP. |
| P0 | How are events detected and evaluated? | Determines whether matching is synchronous, scheduled, or stream-based. | Accept a normalized event, evaluate enabled alerts immediately, and persist the decision. |
| P0 | What authentication and authorization model is appropriate? | Affects every user/admin endpoint and data isolation. | Use a simple explicit user identity suitable for local demonstration, with server-side user/admin authorization; approve before implementation. |
| P0 | What administrative capabilities are required? | Read-only monitoring and destructive management have different risks. | Start with inspectable users, alerts, events, and deliveries plus safe alert enable/disable; defer destructive/global actions. |
| P1 | Can users create multiple alerts? | Affects schema, navigation, lifecycle, and tests. | Yes, multiple alerts per user. |
| P1 | How should duplicate notifications be prevented? | Affects idempotency keys, persistence, and provider calls. | Use `(event_id, alert_id, channel)` uniqueness for delivery work. |
| P1 | What happens when notification delivery fails? | Affects user trust, retries, status, and admin operations. | Record failed attempts, expose status, and allow bounded retry behavior; never report success. |
| P1 | How are Slack integrations configured? | Webhooks, OAuth app installations, and channel selection have different security and UX. | Use a destination value abstracted behind provider configuration; for a demo, use a test destination or webhook-compatible adapter. |
| P1 | What email provider and sender identity are available? | Provider choice and credentials affect feasibility and compliance. | Use a provider interface and deterministic adapter until a provider is approved. |
| P2 | Are alerts personal, shared, or organization-scoped? | Changes authorization and data model. | Personal alerts only for MVP. |
| P2 | What are delivery timing, batching, rate limits, and retention expectations? | Changes scheduling, queueing, and storage. | Immediate per-event attempt, bounded history, no batching or SLA claims. |
| P2 | What event fields are required for each category? | Determines validation and UI details. | Use one normalized envelope with category-specific optional payload fields. |

## E. User roles and permissions

### Normal user

- Create, view, update, enable/disable, and delete their own alerts.
- Configure and validate their own notification destinations.
- View their own delivery outcomes and relevant failure status.
- Cannot view or modify other users’ alerts, destinations, or delivery records.
- Cannot access administrative views.

### Administrator

- View users, alerts, normalized events, matching decisions, deliveries, and failure details needed for investigation.
- Enable/disable or quarantine an alert when necessary, subject to auditability.
- May inspect configuration metadata without reading provider secrets.
- Cannot automatically be assumed to have unrestricted access to destination secrets, raw credentials, or destructive bulk operations.

### Authorization model proposal

Use explicit role checks plus resource ownership checks. Administrator access is a separate capability, not a bypass of all data-handling safeguards. This model is **proposed and requires approval**.

## F. User stories and acceptance criteria

### US-01: Create an alert

As a user, I want to define an alert condition and destination so that matching events notify me.

- **AC-01.1:** Given an authenticated user, when a valid alert is submitted with a name, category, matching criteria, and at least one valid channel, then the alert is persisted as enabled.
- **AC-01.2:** When required fields or channel configuration are invalid, the request is rejected with field-level actionable errors and no partial alert is created.
- **AC-01.3:** A user can create more than one alert without overwriting an existing alert.

### US-02: Manage my alerts

As a user, I want to inspect and control my alerts.

- **AC-02.1:** A user can list and inspect only their own alerts.
- **AC-02.2:** A user can update, enable, disable, and delete their own alert.
- **AC-02.3:** An unauthorized cross-user access attempt is rejected and does not reveal whether the resource exists.

### US-03: Process a matching event

As a user, I want a matching event to trigger the configured notification.

- **AC-03.1:** Given an enabled alert and a matching normalized event, the system creates one delivery record per selected channel.
- **AC-03.2:** Given a non-matching event, the system creates no delivery for that alert.
- **AC-03.3:** Reprocessing the same event does not create duplicate delivery work for the same alert and channel.
- **AC-03.4:** The matching decision is inspectable for authorized operational review.

### US-04: Receive notification results

As a user, I want delivery outcomes to be truthful.

- **AC-04.1:** Email and Slack are invoked through the same provider contract.
- **AC-04.2:** A successful provider result records success.
- **AC-04.3:** A provider failure records failure and diagnostic-safe detail; it never records success.
- **AC-04.4:** Provider credentials and sensitive destination values are not exposed in UI responses or logs.

### US-05: Inspect operations

As an administrator, I want to investigate alert processing and delivery activity.

- **AC-05.1:** An authorized administrator can view users, alerts, events, matching outcomes, and delivery statuses.
- **AC-05.2:** An ordinary user cannot access administrative views or endpoints.
- **AC-05.3:** Administrative data identifies failures and relevant timestamps without exposing secrets.

### US-06: Add a future channel

As a maintainer, I want to add a notification channel without changing alert evaluation.

- **AC-06.1:** Channel selection is represented by a provider contract.
- **AC-06.2:** Adding a provider requires provider registration/configuration and provider-specific tests, not changes to matching rules.
