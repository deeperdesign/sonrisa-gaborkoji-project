# Backend Quality Review

## Review scope

Reviewed the complete `apps/api/src` backend against the approved modular-monolith architecture, OOP/SOLID goals, authorization rules, validation, persistence and transaction behavior, queue/provider delivery, secret handling, test coverage, and current documentation.

## Overall assessment

The backend has useful module boundaries and is maintainable for the MVP. `AlertService`, `EventProcessingService`, `NotificationDeliveryService`, `ProviderRegistry`, provider adapters, authentication, topics, and persistence are separated enough to support focused changes. Core alert, matching, authorization, and provider-registry tests are strong.

It is not production-ready yet. The largest risks are failure recovery around event-to-queue orchestration, weak API DTO validation for normalized events, and low coverage around queue processing and provider failure/retry behavior.

## Confirmed findings

### Resolved — Event persistence and queue creation are recoverable after queue failure

- **Location:** `apps/api/src/events/event-processing.service.ts`, `apps/api/src/notifications/notification-delivery.service.ts`
- **Expectation:** A matching event should either create recoverable delivery work or report a durable failure without losing the opportunity to retry.
- **Correction:** Delivery rows remain durably `pending` when `queue.add()` fails. Pending rows are requeued on module startup and when a duplicate source event is received, using the deterministic idempotency key as the BullMQ job ID. Queue errors are surfaced to stderr while preserving the recovery record.

### Resolved — Normalized admin events are validated at the HTTP boundary

- **Location:** `apps/api/src/app.controller.ts` (`POST /admin/events`), `apps/api/src/events/event-processing.service.ts`
- **Expectation:** External/admin input must be validated before persistence and matching.
- **Correction:** `NormalizedEventValidator` now rejects non-object payloads, empty required text, invalid dates, and non-finite optional numeric fields before persistence or matching. Tests cover malformed source IDs, missing titles, invalid dates, and invalid severity.

### Resolved — Production configuration rejects unsafe defaults

- **Location:** `apps/api/src/config.ts`
- **Expectation:** Unsafe development credentials should not silently be accepted in a deployed backend.
- **Correction:** Production startup now rejects the default JWT secret and requires `AUTH_COOKIE_SECURE=true`; live mode retains its provider credential checks.

### Resolved — Delivery history persistence is separated

- **Location:** `apps/api/src/notifications/notification-delivery.service.ts`
- **Expectation:** OOP/SOLID boundaries should keep orchestration, history queries, queue lifecycle, provider execution, attempt persistence, and SSE publishing cohesive.
- **Correction:** `DeliveryHistoryService` now owns viewer-scoped list and clear operations. `NotificationDeliveryService` is limited to queue lifecycle, delivery creation/recovery, provider execution, attempts, and update publication. Additional queue-worker extraction remains a future refinement.

### Medium — Provider failure/retry behavior remains under-tested

- **Location:** `apps/api/src/notifications/notification-delivery.service.ts`, provider adapters
- **Expectation:** Retry, timeout, permanent failure, attempt numbering, and persistence-before-publish behavior require regression coverage.
- **Evidence:** Provider adapters cover local results and basic live success/failure mapping. `NotificationDeliveryService` still needs focused tests for queue failure, worker processing, retry attempt state, and provider lookup failure.
- **Impact:** The most operationally sensitive code can regress while the overall suite remains green.
- **Status:** Deferred beyond the current hardening pass; the durable pending-row recovery path is implemented and documented.

### Medium — API layer uses untyped records and string-based exception classification

- **Location:** `apps/api/src/app.controller.ts`
- **Expectation:** Controllers should map typed domain errors to HTTP responses consistently.
- **Evidence:** Most bodies are `Record<string, unknown>`, and several handlers infer authorization by checking whether an error message contains `"Administrator"` or compare exact message strings.
- **Impact:** Message wording changes can alter HTTP status behavior; malformed bodies have inconsistent error contracts.
- **Recommended correction:** Introduce DTOs and typed domain error classes/error codes, then centralize exception mapping in an exception filter or dedicated mapper.

### Low — Documentation validation counts were stale

- **Location:** `docs/validation/implementation-verification.md`
- **Expectation:** Validation artifacts must reflect the current implementation.
- **Evidence:** The document reported older suite/test counts before the hardening additions.
- **Correction:** Updated below with the current review evidence.

## Positive findings

- Dependency injection separates major backend services and keeps event matching pure.
- Alert ownership and role authorization are tested, including the admin/user boundary.
- Provider selection is abstracted behind `NotificationProvider` and `ProviderRegistry`.
- SQLite constraints protect delivery idempotency and alert-match uniqueness.
- Sensitive topic credentials are encrypted when configured and excluded from projections.
- Cookie, origin, SSE isolation, delivery-history visibility, and destination redaction have focused tests.
- The backend uses transactions for alert/topic mutations and viewer-history hiding.

## Coverage evidence

Command:

```bash
docker compose build api
docker run --rm \
  -v "$PWD/apps/api/test":/app/apps/api/test:ro \
  -v "$PWD/apps/api/tsconfig.test.json":/app/apps/api/tsconfig.test.json:ro \
  sonrisa-gaborkoji-project-api npm test --workspace @world-alerts/api -- --coverage
```

Observed:

- 14 suites, 54 tests passed.
- 78.88% statements, 62.09% branches, 81.81% functions, 82.13% lines.
- Provider adapter coverage improved to 91.66% statements.
- `NotificationDeliveryService` remains 40.98% statements.

Frontend validation also passed with 9 files and 37 tests. API and web production builds passed.

## Review decision

**Conditional approval for the MVP:** the modularity and core behavior are acceptable for the challenge, but the high-severity queue recovery and event-validation findings should be addressed before treating the backend as production-ready. Live SMTP/Slack delivery remains unverified without real credentials.
