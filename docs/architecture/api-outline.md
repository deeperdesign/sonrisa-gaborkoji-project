# API Outline

**Status:** Preliminary contract proposal; not approved for implementation.

The API is resource-oriented and versioned under `/api/v1`. Authentication is required for all endpoints except an explicitly controlled local/demo identity bootstrap, if approved.

## User and identity

| Method | Endpoint | Responsibility | Authentication |
|---|---|---|---|
| `GET` | `/api/v1/me` | Return the current user and role | Required |
| `POST` | `/api/v1/session` | Establish the approved demo/session identity | Approval required for exact model |
| `DELETE` | `/api/v1/session` | End the current session | Required |

## Alerts

| Method | Endpoint | Responsibility | Authentication |
|---|---|---|---|
| `GET` | `/api/v1/alerts` | List current user’s alerts with status and channels | User |
| `POST` | `/api/v1/alerts` | Create an alert and channel configurations | User |
| `GET` | `/api/v1/alerts/{alertId}` | Inspect an owned alert and safe recent outcomes | Owner/admin |
| `PATCH` | `/api/v1/alerts/{alertId}` | Update mutable alert fields | Owner/admin policy |
| `POST` | `/api/v1/alerts/{alertId}/enable` | Enable an alert after validation | Owner/admin policy |
| `POST` | `/api/v1/alerts/{alertId}/disable` | Disable an alert | Owner/admin policy |
| `DELETE` | `/api/v1/alerts/{alertId}` | Delete or archive an alert | Owner/admin policy |

Request considerations:

- Create/update must validate category, condition shape, channel type, destination, and enabled-state prerequisites.
- Updates should be partial but must not permit ownership changes.
- Responses must omit provider secrets and internal diagnostic details.
- Cross-user access must return the approved unauthorized/not-found behavior consistently.

## Events

| Method | Endpoint | Responsibility | Authentication |
|---|---|---|---|
| `POST` | `/api/v1/events` | Submit a normalized fixture/manual event for evaluation | Admin or controlled demo capability |
| `GET` | `/api/v1/events` | Inspect received events and processing status | Admin |
| `GET` | `/api/v1/events/{eventId}` | Inspect event and safe matching outcomes | Admin |

The ingestion endpoint must validate category, stable source identifier, timestamps, payload size, and category-specific fields. Repeated source identifiers must be handled idempotently.

## Deliveries

| Method | Endpoint | Responsibility | Authentication |
|---|---|---|---|
| `GET` | `/api/v1/deliveries` | List current user’s delivery outcomes | User |
| `GET` | `/api/v1/deliveries/{deliveryId}` | Inspect an owned delivery outcome | Owner/admin |
| `POST` | `/api/v1/deliveries/{deliveryId}/retry` | Request a bounded retry for a failed delivery | Admin or owner policy |
| `GET` | `/api/v1/admin/deliveries` | Filter operational delivery activity | Admin |

Retry semantics, ownership, and maximum attempts require approval.

## Administration

| Method | Endpoint | Responsibility | Authentication |
|---|---|---|---|
| `GET` | `/api/v1/admin/users` | Inspect users and safe status metadata | Admin |
| `GET` | `/api/v1/admin/alerts` | Inspect alerts across users with safe filters | Admin |
| `GET` | `/api/v1/admin/matches` | Inspect matching decisions | Admin |
| `GET` | `/api/v1/admin/health` | Report safe dependency/configuration status | Admin |
| `POST` | `/api/v1/admin/alerts/{alertId}/disable` | Disable an unsafe or problematic alert | Admin |

Destructive bulk operations, secret retrieval, and unrestricted impersonation are out of scope unless explicitly approved.

## Contract conventions

- Success responses use resource-specific JSON objects; collection responses include stable pagination metadata if needed.
- Validation failures use a consistent `400`/`422` envelope with field paths and safe messages.
- `401` indicates missing/invalid authentication; `403` indicates authenticated but insufficient permission.
- `404` and cross-user resource behavior must follow one documented policy.
- `409` represents idempotency or state conflicts.
- `429` is reserved for rate limits if introduced.
- `5xx` responses do not expose provider credentials, stack traces, or raw external responses.
- API versioning begins at `v1`; breaking changes require a new version or human approval.
- Idempotent event submission should accept a stable source event identifier or idempotency key.
