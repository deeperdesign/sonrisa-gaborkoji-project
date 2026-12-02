# Frontend Quality Review

## Scope

Reviewed the React/Vite frontend against the approved user/admin workflows, database-backed topics, channel-specific alert destinations, delivery-history visibility, validation, cookie authentication, SSE updates, and the repository's OOP/SOLID expectations.

## Findings and corrections

### High — Editing an external topic could silently clear its API URL

- **Location:** `apps/web/src/components/TopicManager.tsx`
- **Expectation:** An administrator must be able to edit a topic without unintentionally changing its source configuration.
- **Evidence:** Selecting an existing topic initialized `apiUrl` to an empty string. Saving the topic serialized that empty value as `null`, clearing a configured source even when the administrator did not edit the field.
- **Impact:** A normal metadata edit could switch a topic from external-source mode to demo mode.
- **Correction:** Admin topic projections now include the non-secret API URL, and the edit form initializes from that value. Credentials remain write-only and are not returned.
- **Regression coverage:** Backend topic-service coverage verifies admin source URL visibility while public topic projections remain secret-safe.

### Medium — Empty topic selection was only browser-validated

- **Location:** `apps/web/src/validation/alert-form.ts`
- **Expectation:** Client validation should provide a deterministic error before submitting an invalid alert.
- **Evidence:** The topic control was required in markup, but the shared validator did not reject an empty category.
- **Correction:** `validateAlertDraft` now rejects an empty topic with a focused regression test. Backend validation remains authoritative.

## Positive findings

- The frontend separates API access, domain-facing services, validation helpers, delivery-update transport, and presentational components.
- Admin-only topic management and user-only alert creation/listing are enforced in the rendered component tree and remain server-authorized.
- Email and Slack destinations use channel-specific fields and validation.
- SSE cleanup and bounded polling fallback are explicit and tested.
- Cookie credentials are consistently included by `ApiClient`; no token is stored in browser JavaScript state.
- Topic credentials are write-only in the form and are not exposed in topic projections.

## Residual risks

- `App` is the application coordinator and owns session, dashboard, topic, and delivery-history orchestration. This is acceptable for the MVP but would be a candidate for extraction into focused hooks or feature containers as the UI grows.
- Component-level interaction tests are limited because the project currently uses service/validation tests without a DOM testing library. The 30 frontend tests cover the highest-risk mapping, validation, authentication, and SSE seams, but not every rendered interaction.
- Live browser behavior still requires manual or end-to-end validation for real SMTP/Slack delivery and cross-profile authentication.

## Validation

- Frontend tests: 7 files, 30 tests passed.
- Frontend TypeScript/Vite production build passed.
- Backend tests after the topic contract correction: 15 suites, 58 tests passed.
- `git diff --check` passed.

## Review decision

**Approved for the MVP after correction.** The confirmed source-configuration defect was fixed and regression-tested. The remaining component-test and coordinator-size risks are documented follow-up items, not release-blocking defects for the current challenge scope.
