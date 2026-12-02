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
| Backend tests and coverage | Mounted `apps/api/test` and `tsconfig.test.json` into the Node 22 image; `npm test --workspace @world-alerts/api -- --coverage` | 14 suites / 54 tests passed; 79.62% statements, 62.70% branches |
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

### QA-01 — Medium — queue worker failure/retry behavior lacks independent regression coverage

- **Requirement/assumption:** Provider failures, retry attempts, pending delivery recovery,
  and durable delivery status must remain observable and recoverable.
- **Evidence:** The backend coverage run passed, but `notification-delivery.service.ts`
  reported only 19.64% statements and 0% branch coverage. Existing tests verify the
  pending-row design and provider adapters, but do not execute the worker's provider
  failure, retry-attempt, lookup-failure, or persistence-before-publish paths end to end.
- **Impact:** A regression in the operationally sensitive queue path could pass the suite
  while losing or misreporting deliveries. The implementation documents startup and
  duplicate-event recovery, but this pass did not prove those paths under a failing queue
  or provider.
- **Status:** Risk / missing evidence, not a reproduced production failure.
- **Suggested correction:** Add deterministic worker tests with a fake queue and provider
  covering success, permanent failure, retry attempt numbering, missing rows, and
  requeue after `queue.add()` failure.

### QA-02 — Low — production API image does not contain test sources

- **Reproduction:** `docker run --rm qa-world-alerts-api npm test --workspace @world-alerts/api`
  fails because `/app/apps/api/test` is absent. Mounting the repository test directory and
  `tsconfig.test.json` makes the documented Node 22 test command pass.
- **Impact:** The runtime image is not self-testable and the ad-hoc validation command
  requires test-source mounts. This does not affect the production runtime.
- **Status:** Tooling/documentation limitation; existing verification command includes the
  required mounts.
- **Suggested correction:** Keep production images lean, but provide a dedicated test
  Docker target or a documented `docker compose` test service.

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

**Passed with medium operational test-coverage risk and low test-image ergonomics risk.**
Do not represent this result as proof of real email/Slack delivery, arbitrary source
polling, or production readiness.
