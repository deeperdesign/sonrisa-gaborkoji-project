# Backend Refactor Validation Matrix

| Area | Case | Command/evidence | Result |
|---|---|---|---|
| Matching | AND criteria, case-insensitive text, missing thresholds | `npm test` / `matching.spec.ts` | Passed |
| Alert validation | Valid normalization and malformed inputs | `npm test` / `alert-validator.spec.ts` | Passed |
| Providers | Built-in lookup, extension registration, unsupported provider failure | `npm test` / `provider-registry.spec.ts` | Passed |
| Compilation | API and web TypeScript/Vite builds | `npm run build` | Passed |
| Authentication | Seeded user/admin login and ownership boundary | Refactored Compose smoke path | Passed |
| Delivery lifecycle | Matching event queues and records local provider result | Refactored Compose smoke path | Passed |
| Duplicate events | Same source event submitted twice | Refactored Compose smoke path | Passed; second request returned `duplicate: true` and zero new deliveries |
| Admin authorization | Normal user submits admin event | Refactored Compose smoke path | Passed; response was HTTP 403 |
| Live providers | Real SMTP/Slack delivery | No credentials available | Not tested |
| Frontend API client | Auth headers, JSON response, normalized HTTP errors | `npm test --workspace @world-alerts/web` | Passed |
| Frontend validation | Required fields, email destination, Slack webhook destination | `npm test --workspace @world-alerts/web` | Passed |
| Frontend service mapping | Alert form draft maps to API contract | `npm test --workspace @world-alerts/web` | Passed |
| Frontend build | TypeScript and Vite production bundle | `npm run build --workspace @world-alerts/web` | Passed |
| Cookie authentication | Login sets protected cookie; `/me` restores session; logout clears it | Docker Compose cookie-jar smoke test | Passed |
| Origin protection | Mismatched state-changing origin rejected | Docker Compose cookie-jar smoke test | Passed; HTTP 403 |
| Invalid cookie handling | Malformed cookie does not cause a server error | `auth-cookie.spec.ts` | Passed |
| Live update publisher | User isolation, admin visibility, internal user id removal, subscription cleanup | `npm test --workspace @world-alerts/api` / `delivery-update.publisher.spec.ts` | Passed |
| Live update client | Credentialed SSE subscription, event parsing, malformed-event handling, cleanup | `npm test --workspace @world-alerts/web` / `delivery-update-service.test.ts` | Passed |
| Live update compilation | API and web production builds | `npm run build` | Passed |
| Live update end-to-end | Authenticated user SSE received `delivery.updated` after admin submitted matching event | Docker Compose multi-session curl smoke test | Passed |
| Alert persistence | Create, hydrate, update, soft-delete, ownership isolation, channel replacement, destination redaction | `npm test` / `alert.service.spec.ts` | Passed |
| Event orchestration | Admin authorization, matching delivery enqueue, durable match record, duplicate source-event handling | `npm test` / `event-processing.service.spec.ts` | Passed |
| Authentication service | Demo seeding, valid authentication, invalid credentials, safe user projection | `npm test` / `auth.service.spec.ts` | Passed |
| Frontend dashboard service | Dashboard aggregation and deterministic admin demo-event request | `npm run test --workspace @world-alerts/web` / `alert-service.test.ts` | Passed |
| Dynamic topic seeding | New database contains breaking news, market movement, and natural disaster topics | `topic.service.spec.ts` and Compose smoke test | Passed |
| Topic authorization and lifecycle | Admin CRUD, non-admin denial, referenced-topic deletion conflict | `topic.service.spec.ts` | Passed |
| Topic source configuration | URL, interval validation, credential metadata projection, demo-mode restriction | `topic.service.spec.ts` | Passed |
| Topic edit source preservation | Editing an existing configured topic retains its API URL unless explicitly cleared | `topic.service.spec.ts`; `frontend-quality.md` | Passed |
| Topic-selected demo delivery | Admin selects a seeded topic, submits demo event, matching user receives delivery processing | Docker Compose smoke test | Passed |
| Scheduled external polling | Configured API is polled and arbitrary provider payloads are normalized | No selected provider contract | Deferred |
| Delivery history metadata | Delivery list exposes and renders topic, channel, and latest status timestamp | API build, frontend build, Docker Compose delivery-history smoke test | Passed |
| Delivery fan-out clarity | Separate deliveries from distinct matching alerts remain separate and expose alert identity | Admin delivery inspection and `alert_name` projection | Passed |
| User alert removal | Authenticated users can remove their own alert and the dashboard removes it after successful deletion | User dashboard remove action, confirmation, `DELETE /alerts/:id` ownership path, frontend alert-service test | Passed |
| Channel-specific recipient input | Email alerts show an email recipient field and Slack alerts show a Slack webhook URL field | Alert form channel selection and validation tests | Passed |
| Notification modularity review | Provider seams, channel contracts, registration, configuration, and frontend coupling reviewed for future channels | `artifacts/reviews/notification-modularity.md`; backend Docker tests; frontend tests | Passed with medium findings |
| Role workflow authorization | Users manage personal alerts; admins manage operational topics/events and cannot create or delete alerts | `artifacts/reviews/role-workflow-audit.md`; backend and frontend role regression tests | Passed |
| Viewer-specific delivery history clearing | User clearing hides only user history; admin clearing hides only admin history | `delivery-history.spec.ts`, frontend service test, API/web build | Passed |
| Natural-disaster demo matching | Natural-disaster demo fixture matches the seeded earthquake subscription and queues delivery | `event-processing.service.spec.ts` | Passed |
| Boundary input validation | Empty required fields, malformed email destinations, invalid Slack/API URLs, invalid topic intervals, and empty keywords are rejected by UI/API validation | Backend `alert-validator.spec.ts`; frontend `input-validation.test.ts`, `alert-form.test.ts`; API/web build | Passed |
| Backend quality review | OOP/SOLID boundaries, failure paths, security defaults, tests, and documentation reviewed | `artifacts/reviews/backend-quality.md`; Docker coverage run | Passed with documented worker/controller coverage limitations |
| Full-stack integrity | Frontend/backend builds, tests, coverage, Compose startup, role authorization, cookie sessions, and origin protection | `artifacts/reviews/full-stack-integrity.md`; Docker Compose and curl smoke checks | Passed |
| Independent QA handoff | Fresh Node 22 backend coverage, web coverage/build, image/Compose checks, seeded HTTP role/origin/input/secret/demo flows | `artifacts/reviews/qa-validation.md`; commands and outputs recorded | Passed after queue-worker and test-image corrections; live providers and polling not tested |
| Queue worker/provider recovery | Successful processing, transient retries, attempt persistence, missing rows, queue submission failure, pending requeue | `notification-delivery.service.spec.ts`; dedicated `api-test` Compose profile | Passed |
| Reproducible backend test image | Backend tests run without mounting test sources into the production image | `Dockerfile.api.test`; `docker compose --profile test run --rm api-test` | Passed |
| OpenAPI contract | Generated Swagger document includes implemented route groups, request schemas, cookie/Bearer schemes, and SSE route metadata | `openapi.contract.spec.ts`; Compose smoke test for `/openapi.json` and `/docs` | Passed |
| Resource-controller separation | Health, auth, alerts, topics, deliveries, and administration routes are separated into cohesive controllers without changing public paths | API build, controller boundary tests, full API suite | Passed |
| Structured API errors | HTTP failures are normalized to status, code, message, optional details, and path; frontend client preserves structured fields | `ApiExceptionFilter`; `api-client.test.ts`; API/web build | Passed |
| HTTP integration coverage | Real Nest module wiring and SQLite exercise cookie login, owned alert lifecycle, role boundaries, admin destination redaction, and structured validation errors | `apps/api/test/http.integration.spec.ts`; `npm run test:integration` in the Docker API test image | Passed; queue/provider boundary is mocked |
| Admin inspection | Administrator can inspect users, alerts, processed events, and alert matches without receiving channel destinations | `admin-inspection.service.spec.ts`; admin dashboard inspection view | Passed |
| Alert lifecycle UI | User can edit, enable/disable, and remove an owned alert; failed mutations surface errors | Frontend component/service tests; API lifecycle coverage | Passed |
| Multiple notification channels | One alert can submit email and Slack channels together and preserve channel-specific validation | `alert-service.test.ts`; `AlertForm` channel controls | Passed |
| Structured criteria UI | User can submit keyword, location, severity, symbol, and percentage-change criteria as explicit conditions | `AlertForm`; `alert-form.test.ts`; backend validator/matching tests | Passed |
| Deferred retention/retry policy | Runtime behavior is not claimed beyond current bounded queue/provider handling | Decision D-032; implementation limitations | Deferred |
| Event-to-queue atomicity | SQLite event/match/delivery writes and Redis submission are not a transactional outbox | Decision D-034; queueFailures response and pending requeue behavior | Deferred |
| Explicit EventSource adapter | Normalized event ingestion remains the MVP source boundary; no external poller is claimed | Decision D-032; dynamic topic documentation | Deferred |
| Independent evidence review | Rechecked current source, claims, counts, Node 22 test image, web tests/type check, build, and polling boundary | `artifacts/reviews/independent-evidence-review-2026-12-02.md` | Conditional local/demo readiness; stale count and build-output permission findings recorded |
| Current backend test count | Node 22 Docker test image, `docker compose --profile test run --rm --no-deps api-test npm test` | Command output on 2026-12-02 | Passed: 19 suites / 76 tests; includes 9 web files / 41 tests via root test command |
| Host command behavior | Root test/build/lint commands under installed Node v26.7.0 | `scripts/check-node.cjs` output | Intentionally rejected; Node 22 is required |
| Frontend build repeatability | `npm run build --workspace @world-alerts/web` after Docker-generated output exists | Vite `EACCES` on `apps/web/dist/assets`; directory is root-owned | Evidence gap; clean ignored output or isolate Docker output |
| Documentation provenance | Compare prompt history and older review counts with current test output | Prompt history, QA/full-stack/backend reviews, current Docker run | Historical counts are stale or unlabeled; correction required |
