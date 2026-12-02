# Dynamic Topics and Configurable Event Sources

## Design boundary

```text
Topic catalogue (SQLite)
        |
        +--> user alert topic selection
        |
        +--> admin demo topic selection
        |
        +--> configured EventSource adapter
                    |
                    v
             NormalizedEvent
                    |
                    v
          existing matching and delivery pipeline
```

Topics are domain data. Event-source configuration is an adapter concern associated with a topic. Alert matching consumes a stable `topicId` and normalized event fields; it does not call external APIs.

## Source modes

- `demo`: no API URL is configured; the admin can submit the topic's deterministic fixture.
- `external`: an API URL is configured; a source adapter is responsible for retrieving and normalizing events.

A configured external source failure must remain a visible failure. It must not silently become a demo event, because that would misrepresent external coverage.

## Candidate implementation alternatives

### A — Store configuration and use manual trigger first

Persist topic/source configuration and expose a manual “poll now” or demo action. Add scheduled polling after a concrete provider response contract is selected.

**Benefits:** smallest safe milestone, no scheduler assumptions, easy deterministic tests.  
**Cost:** entering a poll interval has no operational effect until the scheduler milestone.

### B — Add a generic scheduled polling worker now

Persist configuration and run a worker for every configured topic at its interval.

**Benefits:** fulfills the full configuration workflow immediately.  
**Costs:** requires a normalized response contract, credential scheme, scheduler lifecycle, retries, rate limits, concurrency controls, and source health state before any real provider is known.

**Recommendation:** Choose A for the first milestone unless the user approves a specific source response contract and polling operational policy.

## Proposed data model

### Topic

- `id`
- `slug` (unique stable identifier)
- `name`
- `description` (optional)
- `active`
- `demo_event_json`
- `created_at`, `updated_at`, optional `deleted_at`

### Event source configuration

- `topic_id`
- `api_url` (nullable)
- `poll_interval_seconds` (nullable when demo mode)
- `credential_type` (approved allow-list)
- encrypted/write-only credential material
- `enabled`
- safe `last_status`, `last_polled_at`, and `last_error_code`

The exact encryption mechanism and credential schemes require approval. Plaintext credential persistence is not acceptable.

## Authorization and lifecycle

- Only administrators can create, edit, delete, or configure topics.
- Users can read active topics needed for alert creation.
- A new installation seeds the three initial topics: breaking news, market movement, and natural disaster.
- Hard deletion is approved for this demo project when no alerts reference the topic. Deletion is blocked with an actionable conflict when alerts reference it; alerts are never silently reassigned or deleted.
- Inactive topics cannot be selected for new alerts or demo submission, but existing alert history remains inspectable.

## Required adapter contract

The source boundary should receive a topic configuration and return normalized events with stable source identifiers. It must own HTTP authentication, timeout, retry/backoff, pagination/cursors, rate-limit handling, and provider-specific mapping. No credential value crosses into the matching, delivery, SSE, or React layers.

## Current implementation boundary

The database-backed topic catalogue, safe configuration storage, and explicit demo operation are implemented. Scheduled polling remains deferred until a concrete external provider response contract is selected.

## Approval gate

Before implementation, approve:

1. Manual configuration/demo milestone versus scheduled polling now.
2. Topic deletion/reference policy.
3. Credential schemes and encryption/key-management approach.
4. Normalized external API response contract.
5. Poll interval bounds and failure/retry behavior.
