# Live Delivery Updates Design

## Status

**Proposed; implementation not started.**

## Ownership and agent handoff

1. **Product Architect** — confirm that delivery status is the live-update scope and that no broader real-time collaboration is required.
2. **Solution Architect** — compare polling, SSE, and WebSockets and approve the transport-neutral boundary.
3. **Backend Developer** — publish safe delivery status events and expose the authenticated live-update endpoint.
4. **Frontend Developer** — subscribe once after authentication and refresh only the delivery-history state.
5. **QA Engineer** — validate reconnects, authorization isolation, event ordering, fallback behavior, and no full-page reload.

## Confirmed user outcomes

- When an administrator submits a demo event, delivery history updates automatically.
- A logged-in user sees new delivery status without refreshing the page.
- Only the delivery-history module changes; alert form and alert list state are preserved.
- The design should remain maintainable and leave room for future real-time features.

## Current flow and integration point

The existing flow is:

1. Admin calls `POST /admin/events`.
2. `EventProcessingService` matches enabled alerts.
3. `NotificationDeliveryService` persists delivery records and enqueues BullMQ jobs.
4. A worker invokes a provider and updates delivery status in SQLite.
5. The frontend currently sees changes only after an explicit dashboard reload.

The correct publication point is `NotificationDeliveryService`, after durable delivery state changes. The event must not be emitted before the SQLite write succeeds.

## Alternatives

### Alternative A — Periodic polling

The frontend requests `GET /deliveries` every few seconds while authenticated.

**Advantages**

- Smallest implementation.
- Uses the existing REST contract.
- Works through proxies and browser environments without special connection handling.
- Easy fallback when a live connection is unavailable.

**Costs**

- Updates are delayed by the polling interval.
- Repeated requests create unnecessary load while the page is idle.
- Polling does not demonstrate a genuine live-update boundary.

### Alternative B — Server-Sent Events (SSE) — recommended MVP

The backend exposes a one-way authenticated stream such as `GET /events/deliveries`. The frontend uses `EventSource` with credentials and reloads only delivery history when a relevant event arrives.

**Advantages**

- Precisely matches the direction of communication: server to browser.
- Uses HTTP and existing cookies; no WebSocket dependency is required.
- Browser `EventSource` supports automatic reconnect.
- Easier to operate and test than a bidirectional socket.
- Can later carry additional event types through the same stream.

**Costs**

- Connection lifecycle, proxy buffering, and reconnect behavior need explicit handling.
- A single-process in-memory hub does not distribute events across multiple API replicas.
- A fallback is still required when the stream is unavailable.

### Alternative C — WebSockets

The backend opens a bidirectional authenticated socket and publishes delivery events to connected clients.

**Advantages**

- Lowest latency and supports future client-to-server real-time commands.
- Suitable if the product later needs acknowledgements, live admin controls, collaborative views, or many event types.

**Costs**

- Adds a WebSocket protocol and likely dependency/configuration.
- Requires explicit socket authentication, reconnect, connection cleanup, and authorization isolation.
- Multi-instance delivery requires a pub/sub adapter; Redis would become part of live fan-out rather than only queue coordination.
- Bidirectional capability is unnecessary for the current requirement.

## Recommendation

Use **SSE for the MVP**, behind a transport-neutral `DeliveryUpdatePublisher`/hub abstraction:

```text
NotificationDeliveryService
        |
        v
DeliveryUpdatePublisher
        |
        +--> in-process authenticated SSE subscribers
        |
        +--> future WebSocket adapter, if requirements justify it
```

The domain and delivery worker publish an application event, not an SSE-specific object. The HTTP SSE controller adapts that event to the browser stream.

## Proposed event contract

Endpoint:

```http
GET /events/deliveries
Cookie: world_alerts_session=...
Accept: text/event-stream
```

Event name: `delivery.updated`

Payload:

```json
{
  "deliveryId": "delivery-id",
  "alertId": "alert-id",
  "status": "succeeded",
  "providerType": "email",
  "updatedAt": "2026-12-02T16:45:00.000Z"
}
```

Do not include provider secrets, destinations, raw provider responses, or unrelated users' records.

Authorization:

- Normal users receive events only for deliveries belonging to their alerts.
- Administrators may receive operational delivery events according to the existing bounded admin visibility policy.
- The stream must authenticate using the existing HttpOnly cookie.
- A disconnected or unauthorized stream must not affect durable delivery processing.

## Frontend behavior

1. After session restoration, create one `EventSource` subscription with credentials.
2. On `delivery.updated`, call only `AlertService.listDeliveries()`.
3. Update the `deliveries` React state.
4. Do not reload alerts, user state, or the whole page.
5. Close the stream on logout and component unmount.
6. On stream failure, show no false success; use bounded polling fallback or a visible stale-status indicator.

Recommended fallback:

- Use SSE as the primary path.
- On repeated connection failure, poll deliveries at a bounded interval such as 10 seconds.
- Stop polling when SSE reconnects.
- Avoid multiple simultaneous subscriptions or polling timers.

## Reliability and scaling

- Publish only after the durable delivery row/attempt update succeeds.
- Status events are hints to refresh state; the REST delivery list remains authoritative.
- Duplicate or out-of-order events are safe because the frontend replaces the delivery list from the API.
- Native SSE reconnects after transient disconnects; the client should resubscribe on logout/login transitions.
- The MVP may use an in-process hub because Docker Compose runs one API instance.
- If horizontal scaling becomes a requirement, add Redis pub/sub behind the publisher abstraction. Do not use the queue itself as the browser event transport.

## Security and operations

- Reuse cookie authentication and explicit CORS origin configuration.
- Apply per-user filtering before publishing.
- Send keep-alive comments to prevent idle proxy timeouts.
- Disable proxy buffering for the stream where deployment configuration permits.
- Bound subscriber count and clean up disconnected subscribers.
- Log connection failures and subscriber cleanup without logging cookies or secrets.

## Implementation plan

1. Define a typed `DeliveryUpdate` application event.
2. Implement an in-process publisher/subscriber hub with cleanup and user filtering.
3. Publish after delivery enqueue/status transitions.
4. Add an authenticated SSE controller endpoint.
5. Add frontend `DeliveryUpdateService` with `EventSource` lifecycle management.
6. Update only delivery-history state on relevant events.
7. Add fallback behavior for stream errors.
8. Add backend publisher/authorization tests and frontend subscription/cleanup tests.
9. Run an end-to-end test: admin submits event, user delivery module updates, alert module remains unchanged.

## Acceptance criteria

- Admin demo-event submission causes the delivery-history module to update without a page reload.
- A logged-in user receives relevant delivery updates without manually refreshing.
- No delivery event leaks another user's delivery data.
- The delivery list remains correct after duplicate, delayed, or out-of-order notifications.
- Logout closes the live subscription and no further user updates are applied.
- Stream disconnects do not fail or roll back durable delivery processing.
- The frontend has at most one active live subscription per authenticated session.
- A bounded fallback keeps status usable if the live stream is unavailable.

## Approval gate

Before implementation, confirm:

1. SSE is the MVP transport rather than WebSockets or polling-only.
2. The delivery list remains the authoritative REST read model.
3. An in-process hub is acceptable for the single-API-instance challenge deployment.
4. A bounded polling fallback is acceptable when SSE is unavailable.
