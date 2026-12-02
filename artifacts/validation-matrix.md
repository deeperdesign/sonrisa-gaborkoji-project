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
