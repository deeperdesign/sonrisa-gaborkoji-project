# Full Team Review Cycle

**Date:** 2026-12-02  
**Scope:** Current repository state after the administrator-owned legacy alert delivery fix  
**Method:** Independent review by all 10 repository custom agents  
**Status:** Review complete; implementation changes require prioritization and approval

## Current evidence

- Backend Docker validation: 15 suites / 59 tests passed.
- Frontend validation: 9 test files / 37 tests passed.
- Docker Compose configuration, API/web builds, runtime smoke checks, and health checks passed.
- Host Node.js 26 remains unsupported; the repository requires Node.js 22.
- Live SMTP/Slack delivery, external polling, browser accessibility, and responsive browser testing remain unverified or deferred.

## Prioritized findings

### High priority

1. **Admin operational inspection is incomplete.** The approved scope calls for inspection of users, alerts, processed events, matches, and deliveries. Current API/UI coverage exposes alerts, deliveries, and topics, but not users, events, or matches.
2. **Live queue startup can leave deliveries pending.** Reproduced and corrected during fixture validation: queue submission now fails fast, reports `deliveries: 0`, preserves the pending row, and duplicate-event reconciliation recovers it after Redis returns.
3. **Live Slack destinations permit SSRF.** Any HTTP(S) URL is accepted and fetched by the server. Restrict live Slack destinations to approved webhook hosts and enforce egress controls.
4. **Administrative alert projections expose destinations.** `/admin/alerts` can return recipient email addresses and Slack webhook URLs. Administrative projections must redact destinations, especially webhook secrets.
5. **Current process artifacts misrepresent project status.** `artifacts/plan.md`, prompt history, approval statuses, and several architecture/review documents still describe discovery or preliminary design despite implementation and QA completion.

### Medium priority

1. **Alert lifecycle UI is incomplete.** Users can create and delete alerts, but cannot edit, inspect details, or enable/disable them through the frontend despite backend support.
2. **The frontend supports only one channel per alert.** The backend supports a channel collection, while the UI models one email or Slack destination.
3. **Structured alert criteria are not exposed in the UI.** Backend matching supports location, severity, symbols, and percentage changes, but the form primarily exposes keywords.
4. **HTTP request validation and error mapping are weak.** Untyped controller bodies, message-based exception classification, and malformed-body paths can produce inconsistent 400/500 responses.
5. **Provider calls lack bounded timeouts.** SMTP and Slack operations can occupy worker slots indefinitely.
6. **Concurrent duplicate event requests are not mapped cleanly.** A race can surface a raw SQLite uniqueness error instead of the documented duplicate response.
7. **Retry and retention documentation diverge from implementation.** `retry_pending` and the approved 30-day retention policy are not fully represented in runtime behavior.
8. **The documented event-source adapter boundary is implicit.** Normalized event ingestion works, but no explicit `EventSource` interface/adapter exists.
9. **Compose readiness is nondeterministic.** Services use basic `depends_on` without healthchecks/readiness conditions.
10. **Root validation scripts omit the web workspace.** Root `test` and `lint` commands do not cover the complete repository.

### Low/documentation priority

- Historical test counts are not consistently labelled as snapshots.
- The authentication architecture document still describes the superseded in-memory JWT design.
- API documentation describes versioned paths while the implementation uses unversioned paths.
- Prompt-to-change and decision-to-code traceability is incomplete.
- The web image builds production assets but starts the Vite development server.
- Docker base image tags are floating rather than digest-pinned.

## Accepted or explicitly deferred scope

- External topic polling and arbitrary payload normalization remain deferred pending an approved source contract.
- Real SMTP and Slack integrations require credentialed tests before live-delivery claims are made.
- Full browser accessibility, responsive, and SSE reconnect testing are not currently configured.
- WhatsApp is not a drop-in provider today; queue, persistence, retry, and matching seams are reusable, while provider type, validation, UI, and configuration remain coupled.

## Recommended next milestone

1. Fix Redis readiness/requeue observability and redact administrative destinations.
2. Close the Slack SSRF and provider-timeout risks before any live-provider demonstration.
3. Decide whether to implement or formally defer admin inspection, alert lifecycle UI, retention, and structured criteria.
4. Reconcile plan, decision, prompt-history, acceptance, and validation artifacts with the current implementation.
5. Add HTTP-level regression tests and a reproducible browser smoke path.

No review agent modified application files.
