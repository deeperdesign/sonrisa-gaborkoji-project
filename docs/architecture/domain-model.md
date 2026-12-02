# Domain Model

**Status:** Preliminary proposal; not approved for implementation.

## Core entities

### User

Represents an authenticated person and their role. Owns alert definitions and channel configurations. Roles are constrained to normal user and administrator for the MVP proposal.

### Alert

A user-owned rule with a name, enabled state, one event category, explicit structured conditions combined with AND semantics, and selected notification channels. Conditions may include keywords, location/region, minimum severity, and category-specific market symbol plus numeric threshold/direction. It has no provider-specific matching logic.

### AlertChannel

Associates an alert with a channel provider and destination configuration reference. Sensitive configuration is not exposed through ordinary alert responses.

### Event

A normalized occurrence from an event source. It has a stable event identifier, category, occurred/received timestamps, summary, and category-specific structured data.

### AlertMatch

Records whether an event was evaluated against an alert, the result, and a safe explainable reason. This may be retained only for relevant matches in the smallest implementation, but the choice requires validation.

### NotificationDelivery

Represents one intended delivery for an `(event, alert, channel)` combination. It owns status, idempotency key, timestamps, and aggregate result.

### DeliveryAttempt

Records an actual provider attempt, outcome, safe error classification, and timing. It supports later retry analysis without claiming exactly-once external delivery.

### AuditEntry

Optional operational record for administrative or security-sensitive changes. Whether this is Must or Should requires approval.

## Relationships

```mermaid
erDiagram
    USER ||--o{ ALERT : owns
    ALERT ||--o{ ALERT_CHANNEL : configures
    EVENT ||--o{ ALERT_MATCH : evaluated_against
    ALERT ||--o{ ALERT_MATCH : receives
    ALERT_MATCH ||--o{ NOTIFICATION_DELIVERY : creates
    ALERT_CHANNEL ||--o{ NOTIFICATION_DELIVERY : targets
    NOTIFICATION_DELIVERY ||--o{ DELIVERY_ATTEMPT : records
    USER ||--o{ EVENT : may_submit
    USER {
        string id
        string role
        string status
    }
    ALERT {
        string id
        string user_id
        string name
        string category
        json conditions
        boolean enabled
    }
    ALERT_CHANNEL {
        string id
        string alert_id
        string provider_type
        string destination_ref
    }
    EVENT {
        string id
        string source_event_id
        string category
        datetime occurred_at
        json payload
    }
    ALERT_MATCH {
        string id
        string event_id
        string alert_id
        boolean matched
        string reason
    }
    NOTIFICATION_DELIVERY {
        string id
        string event_id
        string alert_id
        string alert_channel_id
        string status
        string idempotency_key
    }
    DELIVERY_ATTEMPT {
        string id
        string delivery_id
        string status
        string safe_error_code
        datetime attempted_at
    }
```

## Invariants

- An alert belongs to exactly one user.
- An alert must have a supported category, at least one valid condition, and at least one valid channel before activation.
- Disabled alerts do not create new delivery work.
- A delivery idempotency key is unique for an event, alert, and channel.
- Provider-specific payload construction is outside rule evaluation.
- Delivery failure is not equivalent to delivery success.
- Administrative access is checked independently of ordinary user ownership.

## Proposed lifecycle states

### Alert

`draft` → `enabled` ↔ `disabled` → `deleted`

Deletion may be soft deletion to preserve delivery history; this is a decision requiring approval.

### Event

`received` → `validated` → `evaluated` → `processed`

Invalid events end in `rejected` with safe validation details.

### NotificationDelivery

`pending` → `succeeded`

`pending` → `failed` → `retry_pending` → `succeeded | failed`

The retry policy and maximum attempts require approval.
