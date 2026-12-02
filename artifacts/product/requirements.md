# Dynamic Topics and Configurable Event Sources

## Confirmed requirements

- Event topics such as breaking news and market movements must be stored in the database, not fixed in frontend or backend code.
- Administrators can create, edit, and delete topics.
- The admin demo-event UI presents topics in a dropdown.
- An administrator can configure an API URL, polling interval, and credentials for a topic's event source.
- If no API URL is configured, the topic supports controlled demo-event submission to subscribed users.
- Real API calls must not occur when the source configuration is absent.
- Future external APIs must connect through the event-source boundary without changing alert matching or notification-provider logic.

## Proposed MVP interpretation

- A topic is a first-class record with a stable identifier, display name, slug, active state, source configuration, and demo fixture.
- Existing categories become seeded topics during migration.
- A new installation starts with seeded topics for breaking news, market movement, and natural disaster.
- User alert creation selects a topic from the same database-backed topic list.
- A configured source is expected to return a documented normalized-event envelope; arbitrary provider payload mapping is not inferred.
- Missing API URL means `demo` source mode. A configured source that fails does not silently fall back to demo mode.
- Credentials are write-only in the UI and never returned in list/detail responses.

## Users and jobs

### Administrator

- Manage the topic catalogue.
- Configure or clear an external source.
- Select a topic and submit its deterministic demo event when no API URL is configured.
- Inspect source configuration status without seeing secrets.

### Alert user

- Select an available topic when creating or editing an alert.
- Receive deliveries for matching events under that topic.

## Must / Should / Could / Won't

### Must

- Database-backed topic CRUD with admin authorization.
- Topic dropdown in admin demo flow and user alert flow.
- Demo submission for topics without an API URL.
- Explicit source configuration validation and no-call demo fallback.
- Stable topic identity in alerts and normalized events.
- Secret-safe API responses and logs.

### Should

- Validate polling interval bounds.
- Make source mode/status visible to administrators.
- Hard deletion is acceptable for this demo project; referenced-alert behavior must still be handled explicitly.
- Add deterministic tests for source configuration and demo fallback.

### Could

- Scheduled polling worker for configured sources.
- Multiple credential schemes and provider-specific payload mappers.
- Topic-specific event history and source health metrics.

### Won't

- Arbitrary provider payload transformation UI.
- Exposing stored credentials.
- Silent demo fallback after a configured API call fails.
- Automatic deletion of referenced topics without an explicit migration policy.

## Open decisions

1. What credential schemes, normalized API response contract, polling scope, interval bounds, and failure policy should be used for external sources?
2. Which credential schemes are required for the first source configuration: bearer token, API-key header, basic auth, or a single approved scheme?
3. What normalized response contract must configured APIs implement?
4. Should polling be implemented in this milestone, or should this milestone only store configuration and retain manual/demo ingestion?
5. What minimum and maximum polling interval should be enforced?
6. Should changing or deleting a topic affect existing alerts, or should existing alerts retain a disabled historical topic reference?
