# Delivery Log Management and Demo Event Selection

## Status

Discovery and approval required; implementation has not started.

## Confirmed requests

- Users need a UI action to delete delivery-log entries.
- Administrators need the same UI capability.
- Delivery history must display a timestamp.
- Administrators need to select the demo event to submit instead of always submitting the fixed natural-disaster fixture.

## Existing constraints

- User delivery visibility is ownership-scoped.
- Administrators can inspect operational delivery activity.
- SQLite is the durable source of truth.
- REST delivery history is authoritative; SSE is only a refresh hint.
- The current notification-delivery table has no deletion marker.
- The current frontend `Delivery` type does not expose `created_at` or `updated_at`.
- The current demo action submits one hard-coded natural-disaster event.

## Proposed smallest design

### Delivery deletion

- Add a single-row delete action to each visible delivery entry.
- User deletion is limited to deliveries belonging to that user's alerts.
- Administrator deletion is limited to deliveries visible under the existing admin delivery policy.
- Use soft deletion with a `deleted_at` field and exclude deleted rows from REST lists and SSE-triggered refreshes.
- Deleting a log removes it from the UI history only; it does not cancel an already queued provider job, undo an external notification, or delete the underlying event/alert.
- Confirm the action and show an explicit error if deletion fails.

Soft deletion is proposed because delivery history is operational evidence and the approved MVP already favors retention and inspectability. It can be changed to hard deletion only with an explicit audit-policy decision.

### Timestamp

- Display `updated_at` as the delivery status timestamp, labeled `Updated`.
- Keep `created_at` available in the API so the UI can distinguish creation time from the latest status transition later.
- Format timestamps for readability while preserving the ISO value in the API.

### Demo selection

- Replace the fixed action with an administrator-only event scenario selector.
- The initial deterministic scenarios would cover the approved categories: breaking news, market movement, and natural disaster.
- Each scenario remains a controlled fixture; administrators cannot submit arbitrary provider payloads from this UI.
- The selected scenario is submitted to the existing admin event-ingestion endpoint.

## Open questions requiring approval

1. **Deletion semantics:** Approve soft deletion and UI hiding, or require permanent hard deletion?
2. **Deletion scope:** Is one-row-at-a-time deletion sufficient for the MVP, with bulk deletion deferred?
3. **Demo selection meaning:** Should the selector choose event category/scenario, notification channel, or a specific alert recipient? The proposal assumes event category/scenario.
4. **Demo scenarios:** Approve one deterministic fixture per existing event category, or provide a different fixed scenario set?
5. **Timestamp label:** Approve showing the latest status transition as `Updated`, or show the initial enqueue time as `Created`?

## Acceptance criteria draft

- Given a visible delivery row, when its owner or an authorized administrator confirms deletion, then it no longer appears in delivery history after refresh.
- Given a user attempts to delete another user's delivery, then the API denies the request and the delivery remains visible to its owner/admin.
- Given a deleted delivery, then its alert, event, and provider processing are not silently cancelled.
- Given a delivery status transition, then the UI displays its latest `updated_at` timestamp.
- Given an administrator selects an approved demo scenario, when they submit it, then the corresponding deterministic event is ingested and delivery history updates through the existing live-update flow.
- Given an invalid or unavailable demo selection, then no event is submitted and an actionable error is shown.
- Given a failed delete or demo submission, then the UI preserves existing data and exposes the failure.

## Implementation sequence after approval

1. Confirm deletion policy, demo-selector meaning/scenarios, and timestamp semantics.
2. Update the decision log and API contract.
3. Add database migration/schema support and ownership-authorized delete service logic.
4. Add backend controller, service, authorization, and regression tests.
5. Add frontend typed models, service calls, confirmation/error states, timestamp rendering, and admin selector.
6. Add frontend interaction tests and verify SSE refresh behavior.
7. Run backend/frontend tests, builds, and a Docker Compose smoke test for both roles.
