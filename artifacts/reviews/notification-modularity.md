# Notification Modularity Review

## Scope and conclusion

This review traced notification type definitions, alert validation, persistence, queue orchestration, provider adapters, configuration, frontend channel selection, and tests.

**Conclusion:** The core delivery pipeline is modular enough to add a WhatsApp adapter without changing event matching, event ingestion, delivery idempotency, queue processing, or SSE updates. It is not currently a plug-in feature end to end: WhatsApp would require coordinated changes to the backend and frontend channel contracts, provider registration, and live configuration.

The current design meets the important architectural boundary in AC-11—rule evaluation does not know provider details—but the user-facing channel model still has an allow-list for email and Slack.

## Confirmed findings

### Medium — Channel support is hardcoded in multiple boundaries

- **Location:** `apps/api/src/types.ts` (`ProviderType`), `apps/api/src/alerts/alert-validator.ts`, `apps/web/src/types.ts`, `apps/web/src/components/AlertForm.tsx`
- **Expectation:** A new notification channel should be addable without changing alert evaluation logic and with consistent validation across clients.
- **Evidence:** `ProviderType` is the union `'email' | 'slack'`; the API validator checks `['email', 'slack']`; the React form renders only two options.
- **Impact:** Adding WhatsApp requires edits in at least the shared backend/frontend channel types, API validation, and UI. This does not affect matching, but it is more coupling than a true provider plug-in.
- **Recommended correction:** Define a provider catalog/capability contract for supported channels and use it for server validation and channel metadata. The frontend should load channel capabilities or use a shared generated contract rather than maintaining a second allow-list.

### Medium — The provider contract cannot express channel-specific configuration

- **Location:** `apps/api/src/notifications/notification-provider.ts`, `apps/api/src/alerts/alert-validator.ts`, `apps/api/src/alerts/alert.service.ts`
- **Expectation:** Email and Slack already have channel-specific destinations, and future channels may need different destination and configuration fields.
- **Evidence:** Every provider receives only `destination: string`; API validation only requires a non-empty string. Slack URL validation exists only in the frontend. WhatsApp commonly needs a phone number plus provider/account credentials, template or opt-in metadata, and potentially a sender identifier.
- **Impact:** A first WhatsApp implementation would either overload the string field, move provider-specific parsing into orchestration/callers, or weaken validation and error reporting. Provider-specific configuration cannot be represented safely or validated at the domain boundary.
- **Recommended correction:** Keep the delivery orchestration generic, but introduce a provider-owned configuration/value-object boundary, for example `validateChannelConfig(config)` and a typed channel configuration JSON object. Keep secrets in provider configuration/secret storage, not in the delivery message.

### Medium — Live provider configuration is not provider-extensible

- **Location:** `apps/api/src/config.ts`, `.env.example`, `apps/api/src/notifications/provider-registry.ts`
- **Expectation:** A new provider should be registerable with isolated credentials and startup validation.
- **Evidence:** The registry directly imports and constructs `EmailProvider` and `SlackProvider`. Live startup validation only recognizes SMTP and `SLACK_WEBHOOK_URL`; the environment example contains no provider-neutral registration or WhatsApp settings.
- **Impact:** Adding WhatsApp requires editing the registry, global configuration, startup validation, and environment documentation. Misconfiguration can be discovered only after those code paths are updated; there is no provider-level configuration validation hook.
- **Recommended correction:** Have providers expose metadata and configuration validation, inject/register provider implementations through Nest providers, and aggregate their startup validation. Keep the current explicit registry acceptable for this MVP, but treat it as the known extension seam.

### Low — Provider registration is manually composed

- **Location:** `apps/api/src/notifications/provider-registry.ts`
- **Expectation:** The registry should depend on abstractions and make adding an adapter low-risk.
- **Evidence:** `ProviderRegistry` constructs concrete providers in its constructor, although it does expose `register()` and the delivery service depends on the registry abstraction.
- **Impact:** A WhatsApp adapter requires editing the registry composition root, but not the delivery worker. This is a bounded maintainability cost, not a release blocker.
- **Recommended correction:** Use Nest dependency injection to provide an array of `NotificationProvider` implementations, or retain the explicit composition root and add a provider contract test for every registered adapter.

## Positive evidence

- `NotificationDeliveryService` selects a provider through `ProviderRegistry` and does not branch on email or Slack.
- `NotificationProvider` normalizes provider outcomes through `DeliveryResult`.
- Queue retries, durable delivery records, idempotency keys, delivery attempts, and SSE updates are shared by all providers.
- `alert_matches` and delivery idempotency are independent of provider implementation.
- `ProviderRegistry` has an extension test and explicitly fails for unsupported providers.
- Provider failures are isolated to the queued delivery job and persisted as delivery outcomes.

## WhatsApp extension plan

A bounded implementation would require:

1. Select the WhatsApp provider contract and transport (for example, Meta WhatsApp Business Cloud API or Twilio), including opt-in/template requirements.
2. Add a `WhatsAppProvider` implementing the existing adapter interface and normalized result contract.
3. Add provider-specific destination/config validation and secret handling.
4. Register the adapter and add startup configuration validation.
5. Add the channel to the API/frontend contract and render a phone-number-specific form.
6. Add adapter contract tests for local mode, success, permanent failure, transient failure, timeout, and malformed provider responses.
7. Run a credentialed integration test before claiming live WhatsApp support.

No WhatsApp code should be added until the transport and credential policy are approved; the current interface is sufficient for a deterministic adapter prototype, but not enough to claim a production-ready WhatsApp integration.

## Validation evidence

- Frontend tests: 6 files, 18 tests passed.
- Backend tests in the supported Node 22 Docker environment: 10 suites, 36 tests passed.
- Production API/web build passed in the preceding alert UI validation.
- A host-side backend test attempt was blocked by the known native `better-sqlite3` binding mismatch; Docker validation is the authoritative backend result.

## Residual questions

- Should supported channel types remain application code, or become administrator-configurable records? The latter is not recommended for provider security; provider code should remain allow-listed.
- Which WhatsApp provider and message policy are in scope?
- Should channel configuration be a typed discriminated union, or a provider-owned JSON schema validated by adapters?
