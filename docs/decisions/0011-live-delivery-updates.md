# ADR-0011: Use SSE for live delivery-history updates

- **Status:** Confirmed by user; implementation authorized
- **Context:** Admin event submission creates asynchronous notification deliveries. The React frontend currently refreshes dashboard data explicitly, but users need delivery history to update without a full-page refresh.
- **Problem:** Select a maintainable live-update transport that fits one-way server-to-browser delivery status updates without adding unnecessary infrastructure.
- **Considered alternatives:** Periodic REST polling; Server-Sent Events; WebSockets.
- **Decision:** Proposed: use authenticated Server-Sent Events for delivery updates, backed by a transport-neutral in-process publisher/subscriber hub. The frontend will refresh only `GET /deliveries` state when a relevant event arrives. REST remains authoritative.
- **Reasons:** SSE matches the one-way flow, uses the existing cookie and HTTP infrastructure, supports automatic reconnect, avoids a new WebSocket dependency, and keeps a future WebSocket adapter possible behind the publisher boundary.
- **Consequences:** Connection lifecycle, proxy buffering, reconnects, user filtering, and a bounded fallback must be implemented. Multi-instance deployment would require Redis pub/sub or another shared fan-out adapter.
- **Validation:** Test user isolation, publish-after-persistence ordering, reconnect/cleanup, logout, duplicate events, admin submission, and delivery-only React updates.
- **Reversal trigger:** Bidirectional real-time commands, collaborative administration, or multi-instance scale requirements would justify reconsidering WebSockets.
- **Approval status:** SSE transport, REST authority, single-instance in-process publishing, and bounded polling fallback are approved.
