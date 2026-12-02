# Assumption Register

| ID | Assumption | Confidence | Why needed | Validation method | Status |
|---|---|---:|---|---|---|
| A-001 | The first release can use normalized deterministic event fixtures instead of live news, market, and disaster providers. | Medium | The brief names event types but provides no source contracts or credentials. | Confirm during architecture design and document the replacement seam. | Open |
| A-002 | A user alert is a persisted rule with explicit match fields rather than an opaque natural-language instruction. | High | Matching must be testable and explainable. | Validate with product journeys and acceptance criteria. | Open |
| A-003 | Email and Slack can initially be represented by deterministic adapters/test doubles if provider credentials are unavailable. | High | External delivery cannot be honestly claimed without executable configuration. | Run adapter contract tests and document integration limits. | Open |
| A-004 | Administration primarily means operational visibility and management of users, alerts, events, and deliveries. | Medium | The brief requires an admin view but defines no exact actions. | Define Must scope before implementation. | Open |
| A-005 | At-least-once event processing with idempotent delivery creation is safer and more demonstrable than silently dropping repeated events. | Medium | Real event sources and retries commonly repeat messages. | Review state model and duplicate-event tests. | Open |
| A-006 | The first slice can use a simple authentication/authorization model suitable for demonstration. | Low | The brief does not specify identity infrastructure. | Decide explicitly during architecture design. | Open |

## Questions that must not be hidden

- Which event source or fixture format is authoritative for the first slice?
- What exact fields define "important" for each category?
- Are Slack destinations user-level webhooks, workspace channels, or app installations?
- What administrator actions are required beyond read-only operational visibility?
- What delivery guarantees and retention period are expected?
