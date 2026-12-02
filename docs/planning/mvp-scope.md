# MVP Scope

**Status:** Approved scope direction; implementation still requires explicit authorization to begin.

## Scope direction confirmed by the user

- The final product must be a working, runnable solution, not only a conceptual prototype.
- The solution should remain focused and avoid unnecessary system complexity.
- Notification providers must be modular and expandable beyond email and Slack.
- Provider extensibility should follow clear object-oriented boundaries and SOLID principles without introducing speculative abstractions.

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
- A working end-to-end delivery path using a Redis-backed background job queue.
- Local deterministic provider mode as the default; optional live integrations through environment configuration.
- Normalized delivery results, startup configuration validation, isolated provider failures, retry handling, and idempotency keys.
- Bounded provider timeout and queue-recovery behavior; retry/retention policy refinement is deferred.
- Soft deletion of alerts while preserving operational history; no 30-day retention guarantee is claimed.
- Persisted delivery history with pending, succeeded, and failed outcomes.
- Administrative views for users, alerts, events, matching outcomes, and delivery results.
- Authorization separating normal users from administrators.
- Validation for invalid input, unauthorized access, duplicate events, and provider failures.
- A clean-checkout setup and reproducible smoke path.
- Decision, prompt, validation, and course-correction documentation.

## Should have

- Category-specific fields such as geography, severity, keywords, or market threshold.
- Retry policy refinement and visible retry-state management.
- Explainable match reasons.
- Search/filtering in the admin view.
- Audit entries for administrative changes.
- Provider health/configuration status without exposing secrets.
- Basic rate limiting or abuse protection at externally reachable ingestion boundaries.

## Could have

- Live news, market, or disaster source integrations.
- Scheduled polling or webhook ingestion; normalized manual/demo ingestion remains the MVP source boundary.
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

The source may be a controlled fixture for the MVP, but the application itself must run through the complete lifecycle. Providers must be isolated behind modular interfaces so additional providers can be added without modifying alert evaluation or orchestration rules. The distinction between a working local provider path and an unverified live external integration must remain explicit.
