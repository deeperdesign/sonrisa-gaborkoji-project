# Backend Refactor Review

## Scope

Review and refactor the NestJS backend to apply practical OOP and SOLID boundaries without changing the existing MVP routes or response shapes.

## Confirmed finding

**Medium — `apps/api/src/app.service.ts` had multiple responsibilities.**

- **Evidence:** One class handled user lookup and seeding, alert CRUD and validation, event ingestion and matching, delivery persistence, BullMQ setup, provider selection, and provider execution.
- **Impact:** Changes to persistence, delivery, or authentication required modifying the same class; unit tests had no narrow seams for those concerns.
- **Correction:** Replaced the god service with `AuthService`, `AlertService`, `AlertValidator`, `EventProcessingService`, `NotificationDeliveryService`, `ProviderRegistry`, provider adapters, and `DatabaseService`.

## Confirmed finding

**Medium — provider implementations and orchestration were coupled in one source file.**

- **Evidence:** Email, Slack, registry, and delivery contract were co-located in `providers.ts`.
- **Impact:** Provider changes had a larger change surface and made contract tests less focused.
- **Correction:** Added a narrow `NotificationProvider` interface, provider registry, and separate email/Slack adapter files.

## Confirmed finding

**Low — production TypeScript compilation included test files.**

- **Evidence:** `rootDir` was `src`, while `include` also contained `test/**/*.ts`.
- **Impact:** Local production builds failed with TS6059.
- **Correction:** Production `tsconfig.json` now includes source only; `tsconfig.test.json` is used by Jest.

## Residual risks

- Persistence remains SQL-oriented inside application services; repository extraction can be a future step if the domain grows.
- Live SMTP and Slack integrations remain unverified without real credentials.
- API DTO validation is still represented by service-level guards rather than dedicated Nest DTO classes.

## Review result

The refactor is acceptable for the approved MVP after the passing build, unit tests, and Compose smoke test. It does not claim production-scale repository or provider integration coverage.
