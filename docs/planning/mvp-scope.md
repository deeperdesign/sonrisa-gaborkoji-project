# MVP Scope

**Status:** Proposed; requires human approval before implementation.

## Must have

- A demonstrable user identity and server-side authorization boundary.
- Multiple user-owned alert definitions.
- Structured alert matching with at least:
  - category: breaking news, market movement, or natural disaster
  - one or more explicit matching fields
  - enabled/disabled state
  - one or more notification channel configurations
- Alert create, list, inspect, update, enable/disable, and delete flows.
- A normalized event model and deterministic event fixture/manual ingestion path.
- Matching evaluation for enabled alerts.
- Idempotent delivery creation for repeated events.
- A provider interface with separate email and Slack implementations.
- Deterministic provider test doubles or configured integrations with honest status labeling.
- Persisted delivery history with pending, succeeded, and failed outcomes.
- Administrative views for users, alerts, events, matching outcomes, and delivery results.
- Authorization separating normal users from administrators.
- Validation for invalid input, unauthorized access, duplicate events, and provider failures.
- A clean-checkout setup and reproducible smoke path.
- Decision, prompt, validation, and course-correction documentation.

## Should have

- Category-specific fields such as geography, severity, keywords, or market threshold.
- Retry of failed delivery with bounded attempts and visible attempt history.
- Explainable match reasons.
- Search/filtering in the admin view.
- Audit entries for administrative changes.
- Provider health/configuration status without exposing secrets.
- Basic rate limiting or abuse protection at externally reachable ingestion boundaries.

## Could have

- Live news, market, or disaster source integrations.
- Scheduled polling or webhook ingestion.
- Slack OAuth installation and workspace/channel discovery.
- Email provider selection and templating.
- Alert grouping, batching, quiet hours, digest delivery, or escalation.
- Shared/team alerts and organization scope.
- Rich alert condition builders and saved templates.
- Delivery metrics and dashboards.

## Out of scope for this challenge

- A production-grade global event aggregation platform.
- Guaranteed real-time delivery or exactly-once external delivery.
- Natural-language interpretation of arbitrary alert descriptions.
- Multiple production provider integrations without credentials and executable verification.
- Full enterprise identity, SSO, multi-tenant billing, or organization administration.
- Unbounded historical event storage or analytics.
- Mobile applications.
- Complex workflow automation, escalation policies, or on-call scheduling.
- Infrastructure distributed across independently deployable services unless validation proves it necessary.

## Essential end-to-end journey

1. A user creates a structured alert.
2. A deterministic event source submits a normalized event.
3. The application evaluates enabled alerts.
4. Matching alerts create channel-specific delivery work.
5. Email and Slack provider adapters execute through a common contract.
6. The system records success or failure for each delivery.
7. An administrator inspects the event, match, and delivery result.

The source and providers may be controlled fixtures or test doubles for the MVP. Their boundaries must remain explicit so live integrations can be added later without changing alert evaluation.
