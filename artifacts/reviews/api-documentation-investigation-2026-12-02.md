# API Documentation Investigation

## Recommendation

Adopt **OpenAPI 3 with NestJS Swagger**. Do not introduce GraphQL for the current challenge scope.

The application already has a REST API, a REST-based React client, cookie authentication, and a separate SSE delivery-update stream. OpenAPI can document and validate that existing boundary incrementally. GraphQL would introduce a second API contract, resolver authorization, a new frontend client model, and a separate decision about subscriptions without addressing a demonstrated product requirement.

## Current state

- API routes are implemented in `apps/api/src/app.controller.ts`.
- The frontend calls REST routes through `apps/web/src/api/api-client.ts` and service classes.
- `apps/api/src/main.ts` enables `ValidationPipe`, but most controllers accept `unknown` bodies and manually validate them in services.
- There are no Swagger/OpenAPI or GraphQL dependencies, schemas, resolvers, or generated clients.
- Responses include database-shaped projections and mixed snake_case/camelCase fields.
- Errors are not represented by one stable documented envelope.
- `docs/architecture/api-outline.md` is a preliminary `/api/v1` proposal and does not match the current unversioned implementation. It must not be presented as the implemented contract.

## OpenAPI implementation path

### Phase 1 — document the existing contract

Add `@nestjs/swagger` and configure `SwaggerModule` in `apps/api/src/main.ts`.

Expose:

- `/docs` for interactive documentation in local/demo mode.
- `/openapi.json` or an equivalent machine-readable document.
- Cookie and bearer security schemes.
- Resource tags for auth, alerts, topics, events, deliveries, admin inspection, and health.

Keep the current paths unchanged during this phase. Do not silently introduce `/api/v1`.

### Phase 2 — make request contracts explicit

Replace raw controller bodies with DTOs:

- `apps/api/src/auth/dto/login-request.dto.ts`
- `apps/api/src/alerts/dto/alert-create-request.dto.ts`
- `apps/api/src/alerts/dto/alert-update-request.dto.ts`
- `apps/api/src/alerts/dto/alert-channel.dto.ts`
- `apps/api/src/alerts/dto/alert-conditions.dto.ts`
- `apps/api/src/topics/dto/topic-create-request.dto.ts`
- `apps/api/src/topics/dto/topic-update-request.dto.ts`
- `apps/api/src/events/dto/normalized-event.dto.ts`

Use nested validation and explicit constraints for channels, criteria, URLs, dates, numeric thresholds, and enums. Decide whether unknown fields should be rejected with `forbidNonWhitelisted` or silently removed; this is a contract decision, not an incidental Swagger change.

### Phase 3 — stabilize response and error contracts

Introduce response DTOs and explicit mapping instead of exposing database rows:

- `UserResponse`
- `AlertResponse`
- `AlertChannelResponse`
- `TopicResponse`
- `DeliveryResponse`
- admin inspection response types
- `HealthResponse`
- login/status responses

Define one safe error envelope with a stable code, message, and optional field details. Update `apps/web/src/api/api-client.ts` to parse structured errors instead of treating the complete response body as a string.

Document `400`, `401`, `403`, `404`, `409`, and dependency-failure responses. Preserve secret redaction and ownership isolation in both mappings and schemas.

### Phase 4 — contract verification and frontend types

Add HTTP-level contract tests using Nest testing modules and Supertest. Validate that representative responses and errors conform to the OpenAPI schemas.

Only after the schema is accurate, optionally generate TypeScript types for the frontend and migrate `apps/web/src/types.ts` incrementally. Keep the existing `ApiClient` abstraction if it remains useful.

## Controller refactor

Splitting the current large `AppController` is not required merely to add Swagger, but it is the most useful maintainability refactor after DTOs are introduced:

- `HealthController`
- `AuthController`
- `AlertsController`
- `TopicsController`
- `EventsController`
- `DeliveriesController`
- `AdminInspectionController`
- `DeliveryEventsController`

Keep route paths and authorization behavior unchanged unless versioning is explicitly approved.

## SSE documentation

Document `GET /events/deliveries` separately because standard OpenAPI support for event streams is limited. Include:

- Cookie authentication.
- `delivery.updated` event name and payload.
- User/admin visibility rules.
- Prohibited internal IDs and secrets.
- Reconnection and frontend polling fallback.
- Single-instance in-process publisher limitation.

Do not replace SSE with GraphQL subscriptions as part of API documentation.

## GraphQL assessment

GraphQL is not recommended for this MVP. It would require `@nestjs/graphql`, `graphql`, resolvers, schema design, cookie-aware GraphQL context, field-level authorization, new frontend query handling, and a decision about whether REST remains supported. It would also require separate testing for query/mutation errors, field redaction, pagination, query complexity, and live updates.

GraphQL becomes reasonable only if a future requirement needs flexible client-selected projections, several independently evolving clients, or a unified subscription/query model. None is currently established.

## Required contract decision

Resolve the conflict between:

- current implemented unversioned paths such as `/alerts`, `/auth/login`, and `/admin/events`; and
- the preliminary `/api/v1` proposal in `docs/architecture/api-outline.md`.

Recommended decision for this challenge: document the current paths as the canonical demo contract and defer versioning until a public-client compatibility requirement exists.

## Suggested acceptance evidence

Add these checks when OpenAPI is implemented:

1. Swagger bootstraps and the document is generated in Docker.
2. Every implemented JSON route appears with the correct method, path, authentication, request schema, response schema, and status codes.
3. Representative login, alert, topic, event, admin, and delivery responses validate against the document.
4. Ownership, role authorization, redaction, duplicate-event, and malformed-input behavior remain unchanged.
5. The SSE event contract is separately documented and tested.
6. Existing backend/frontend tests, builds, and Compose smoke checks continue to pass.

## Conclusion

The smallest safe sequence is: **OpenAPI bootstrap → request DTOs → response/error DTOs → contract tests → optional generated frontend types → optional controller split**. GraphQL should remain deferred.
