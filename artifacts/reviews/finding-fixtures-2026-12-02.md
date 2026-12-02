# Finding Fixture Validation

**Date:** 2026-12-02  
**Environment:** Isolated Docker Compose project, Node.js 22 API image, `PROVIDER_MODE=local`  
**Safety:** No live SMTP or Slack requests were made; the existing application volume was not used.

## Fixture results

### Administrative destination exposure — Confirmed

1. Logged in as the demo user.
2. Created an email alert for `fixture-recipient@example.com`.
3. Logged in as the demo administrator.
4. Requested `GET /admin/alerts`.

**Observed:** The response contained the complete email destination. This confirms the projection leak. Slack webhook destinations use the same projection path and require redaction before live use.

### Slack destination SSRF boundary — Confirmed

1. Logged in as the demo user.
2. Created a Slack alert with `http://127.0.0.1:3000/health` as its destination.

**Observed:** The alert was accepted. Local provider mode did not perform a fetch, but the live Slack provider would fetch the stored URL. Host allow-list validation and outbound egress restrictions are required.

### Redis outage and pending-delivery recovery — Reproduced, then fixed

Before correction, stopping Redis caused the admin event request to remain blocked while queue submission waited on the unavailable connection.

The correction:

- Uses a separate producer Redis connection.
- Disables its offline command queue.
- Bounds connection retries and connection time.
- Returns `deliveries: 0` when scheduling fails while retaining the durable `pending` row.

After correction:

1. Stopped Redis.
2. Submitted a matching admin event.
3. Received a prompt response with `duplicate: false, deliveries: 0`.
4. Confirmed the delivery remained `pending`.
5. Restarted Redis.
6. Re-submitted the same source event.
7. Confirmed duplicate reconciliation requeued the pending delivery and it reached `succeeded`.

## Automated evidence

- Targeted notification delivery tests: 4 passed.
- Complete backend suite: 15 suites / 59 tests passed.
- `git diff --check`: passed.

## Security corrections

- Administrative alert projections now return `[redacted]` for channel destinations while user-owned projections retain the destination needed for user management.
- Slack destinations now require HTTPS on `hooks.slack.com` or `hooks.slack-gov.com`, with a `/services/` path and no credentials or custom port.
- Security regression tests passed: 2 suites / 13 tests.
- Complete backend suite after the corrections: 15 suites / 59 tests passed.
- SMTP and Slack provider operations now use the configurable `PROVIDER_TIMEOUT_MS` bound, defaulting to 10 seconds. Provider adapter tests verify the timeout configuration and abort signal.
- Event insertion now handles a concurrent `sourceEventId` uniqueness race by reconciling the existing event and requeueing pending deliveries instead of exposing a database error.
- Duplicate-event regression and complete backend validation remain green at 15 suites / 59 tests.
- Controller boundaries now reject null, array, and primitive bodies with explicit bad-request errors. Controller boundary tests pass; the complete backend suite is now 16 suites / 62 tests.

## Remaining unattempted findings

Admin inspection completeness, HTTP malformed-body behavior, concurrent duplicate requests, provider timeout behavior, frontend lifecycle gaps, retention, and documentation reconciliation remain separate follow-up work. Live provider tests remain intentionally blocked without explicit credentialed integration approval.
