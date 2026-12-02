# Independent QA Handoff and Validation

## Scope and verdict

Validation was performed independently against the MVP brief and acceptance criteria on
2026-12-02. The MVP is **conditionally passed for local/demo operation**. No blocker or
high-severity functional defect was reproduced. Real SMTP/Slack delivery and external
polling are not claimed.

## Evidence

| Area | Evidence | Result |
|---|---|---|
| Backend Node requirement | `docker build -f Dockerfile.api -t qa-world-alerts-api .`; Node 22 image | Passed |
| Backend tests and coverage | `docker compose --profile test run --rm --no-deps api-test npm test`; `npm test --workspace @world-alerts/api -- --coverage` | 16 suites / 62 tests passed; 85.55% statements, 66.55% branches |
| Frontend tests | `npm run test --workspace @world-alerts/web -- --coverage` | 9 files / 37 tests passed; 76.60% statements |
| Frontend build/type check | `npm run build --workspace @world-alerts/web`; `npm run lint --workspace @world-alerts/web` | Passed |
| Container builds/config | `docker compose config --quiet`; `docker compose build api web` | Passed |
| Runtime smoke | `docker compose up -d`; `GET /health` returned `{"status":"ok","providerMode":"local"}`; web returned HTTP 200 | Passed |
| Session and roles | Seeded user/admin login, `/me`, `/topics`, `/admin/topics` | Passed |
| Authorization and CSRF boundary | Admin `POST /alerts` returned 403; mismatched `Origin` state-changing request returned 403 | Passed |
| Input boundary | Admin event `{"sourceEventId":"x"}` returned 400 (`Event category is required`) | Passed |
| Secret projection | Admin topic response contained no `credentialValue` or test secret; user topic response omitted `apiUrl` | Passed |
| Demo matching and delivery | User alert for `breaking_news` keyword `demo`, then admin topic demo; local delivery history recorded succeeded deliveries with topic/channel/status/timestamp | Passed |
| Live providers | No SMTP/Slack credentials supplied | Not tested; no claim made |
| External polling | Explicitly deferred by product requirements | Not tested / deferred |
| Browser accessibility and responsive audit | No browser automation or assistive technology harness configured | Not tested |

## Findings and residual risk

### QA-01 — Resolved — queue worker failure/retry behavior lacked independent regression coverage

- **Requirement/assumption:** Provider failures, retry attempts, pending delivery recovery,
  and durable delivery status must remain observable and recoverable.
- **Correction:** Added deterministic `NotificationDeliveryService` tests covering successful
  provider persistence and publishing, transient retry attempt numbering, missing delivery
  rows, and recovery after queue submission failure. The service coverage increased to
  76.78% statements and 76.19% branches.

### QA-02 — Resolved — production API image does not contain test sources

- **Correction:** Added `Dockerfile.api.test` and the Compose `test` profile with an
  `api-test` service containing source, test, and test configuration. The production API
  image remains lean, while `docker compose --profile test run --rm api-test` is fully
  self-contained.

### QA-03 — Resolved — Redis outage could block event submission

- **Correction:** Queue production uses a bounded producer connection. Failed scheduling
  returns promptly with a durable pending row and duplicate-event reconciliation recovers it
  after Redis returns.

### QA-04 — Resolved — administrative destinations and unsafe Slack URLs

- **Correction:** Administrative alert projections redact destinations, and Slack validation
  accepts only HTTPS Slack webhook hosts with `/services/` paths.

## Quality review

- Ownership isolation, role checks, cookie authentication, origin checks, topic source
  projection, alert validation, duplicate event handling, and viewer-scoped history were
  covered by tests or HTTP smoke checks.
- Credentials are write-only in topic projections; no live credentialed provider was
  exercised.
- The controller still uses untyped request records and string-based exception
  classification, as documented in the backend quality review. This is maintainability
  risk rather than a reproduced acceptance failure.
- SSE parsing/cleanup and polling fallback have unit coverage; a full browser reconnection
  test was not available.

## Handoff decision

**Passed after correction.** Queue-worker regression evidence and reproducible test-image
execution are now in place. Real email/Slack delivery, arbitrary source polling, and
production readiness remain unclaimed.
Do not represent this result as proof of real email/Slack delivery, arbitrary source
polling, or production readiness.
