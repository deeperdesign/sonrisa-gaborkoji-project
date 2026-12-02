# Full-Stack Integrity Validation

## Validation scope

Validated the current frontend/backend integration against authentication, role boundaries, database-backed topics, alert creation constraints, delivery history, builds, native runtime compatibility, and Docker Compose startup.

## Results

| Area | Command or interaction | Result |
|---|---|---|
| Backend tests | Node 22 Docker test image, `npm test --workspace @world-alerts/api -- --runInBand` | 14 suites, 54 tests passed |
| Frontend tests | `npm test --workspace @world-alerts/web -- --coverage` | 9 files, 37 tests passed |
| Frontend coverage | Vitest V8 coverage | 76.60% statements, 84.96% branches, 60.24% functions, 76.60% lines |
| API build | Node 22 Docker build | Passed |
| Web build/type check | `npm run build` and `npm run lint` for web | Passed |
| Compose configuration | `docker compose config --quiet` | Passed |
| Runtime startup | `docker compose up -d --build` | Redis, API, and web started |
| Health/UI smoke | `GET /health`; `GET /` | API returned local provider health; web returned HTTP 200 |
| User session | User login, `/me`, `/topics` with cookie jar | Passed |
| Admin session | Admin login, `/me`, `/admin/topics` with cookie jar | Passed |
| Role boundary | Admin `POST /alerts` | HTTP 403 |
| Origin boundary | User state-changing request with invalid Origin | HTTP 403 |

## Environment

- Backend validation used Node 22 Alpine because `better-sqlite3` is a native dependency and the host Node 26 runtime is intentionally rejected.
- Provider behavior was local/deterministic; real SMTP and Slack integrations were not exercised.
- Docker smoke checks used the seeded demo accounts and persisted local Compose data.

## Residual limitations

- Full browser automation and accessibility audits are not configured.
- Live external provider delivery remains unverified without real credentials.
- Scheduled polling for arbitrary external event APIs remains deferred.
- Frontend application coverage is strongest around tested role and form paths; untested `App` error/recovery branches remain visible in the coverage report.

## Decision

**Integrity validation passed for the MVP.** No new cross-layer contract or authorization defect was found during this pass.
