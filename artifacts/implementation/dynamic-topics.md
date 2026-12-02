# Dynamic Topics Implementation Notes

## Implemented scope

- Database-backed topics with seeded breaking news, market movement, and natural disaster records.
- Authenticated active-topic listing for user alert creation.
- Administrator topic create, update, list, and delete endpoints.
- Topic deletion returns a conflict when an active alert references the topic.
- Optional API URL, polling interval, credential type, and encrypted credential storage.
- Credential values are write-only and are not returned in topic projections.
- Administrator-selected deterministic demo events for topics without an API URL.
- Frontend topic dropdown for alert creation.
- Frontend administrator topic/source management and demo-event controls.
- Delivery history now shows topic, channel, status, and latest status timestamp.
- Delivery history also shows the alert name so separate subscriptions to the same event are distinguishable.
- Empty `204` API responses are supported by the frontend client.
- Users can remove their own alerts from the dashboard; deletion remains ownership-protected by the API.
- Alert creation uses an email recipient field for email and a Slack webhook URL field for Slack.
- Delivery history can be cleared independently by users and administrators; clearing hides records only from the requesting viewer and preserves the other view.
- The seeded natural-disaster demo includes earthquake wording so the default earthquake subscription matches and queues delivery.
- Frontend and backend validation now reject empty required fields, malformed email destinations, invalid Slack/API URLs, invalid topic intervals, and empty keywords.

## Deliberate boundary

The current implementation stores and validates external source configuration but does not run a scheduled external poller or infer arbitrary provider payload mappings. Normalized manual/demo event ingestion remains the MVP source boundary; a separate `EventSource` adapter and selected external provider are deferred. A future provider must first confirm the normalized response contract, credential scheme, polling lifecycle, timeout/retry policy, and secret-management deployment key. Demo mode is explicit and is disabled whenever an API URL is configured.

## Validation evidence

- Backend: 10 suites, 36 tests passed in the Node 22 Docker environment.
- Frontend: 6 files, 18 tests passed.
- Production API and web build passed.
- Docker Compose smoke test passed for seeded topics, admin authorization, user alert creation, selected topic demo submission, and delivery processing.
