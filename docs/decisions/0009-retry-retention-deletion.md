# ADR-0009: Use bounded retries, configurable retention, and soft deletion

- **Status:** Confirmed by user direction
- **Context:** Provider failures, duplicate events, history retention, and deletion behavior must be explicit for a trustworthy alert system.
- **Problem:** Unbounded retries can spam providers, hard deletion can destroy operational evidence, and inconsistent idempotency can create duplicate notifications.
- **Considered alternatives:** Unbounded retries; no retries; bounded transient-only retries; hard deletion; soft deletion with retained history.
- **Decision:** Retry transient provider failures up to three attempts with bounded backoff; do not retry permanent configuration/validation failures; reuse the same durable delivery idempotency key; retain event/match/delivery/attempt history for a configurable 30-day default; soft-delete alerts; exclude administrator user deletion from the MVP; redact/remove destinations when alerts are deleted.
- **Reasons:** This balances reliability, evidence, and implementation simplicity without claiming exactly-once external delivery.
- **Consequences:** Retry state and attempt history are required. Cleanup is configurable but automatic cleanup may be deferred beyond the demo. Provider-specific transient/permanent classification must be documented and tested.
