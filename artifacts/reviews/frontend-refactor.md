# Frontend Refactor Review

## Scope

Review and refactor the React frontend to apply practical OOP/SOLID boundaries while preserving the approved alert-management workflow and API contract.

## Confirmed finding

**Medium — `App.tsx` had transport, authentication, orchestration, form state, validation, and rendering responsibilities.**

- **Evidence:** The component directly constructed `fetch` requests, parsed errors, logged in users, loaded dashboard data, created alerts, submitted admin events, and rendered every screen.
- **Impact:** Network behavior and UI changes were tightly coupled and difficult to unit test independently.
- **Correction:** Added `ApiClient`, `AuthService`, `AlertService`, typed domain models, and focused components for login, alert creation, alert listing, delivery history, and dashboard layout.

## Confirmed finding

**Medium — Client-side validation was implicit and incomplete.**

- **Evidence:** Forms submitted blank names, keywords, or destinations directly to the API.
- **Impact:** Users received avoidable server errors and provider-specific destination mistakes were not explained before submission.
- **Correction:** Added `validateAlertDraft` with field-specific email and Slack destination checks and accessible validation messages.

## Confirmed finding

**Low — Loading and error states were not explicit.**

- **Evidence:** Actions had no disabled/loading state and fetch failures were rendered as raw response text.
- **Impact:** Users could submit duplicate actions and received inconsistent feedback.
- **Correction:** Added loading states, disabled action controls, status/alert roles, and normalized `ApiError` responses.

## Regression finding

**High — Browser login failed because `fetch` was passed unbound.**

- **Evidence:** The browser reported `Failed to execute 'fetch' on 'Window': Illegal invocation`.
- **Impact:** Users could not authenticate through the refactored frontend.
- **Correction:** `ApiClient` now binds the default browser fetch implementation to `globalThis`; a regression test covers the default path.

## Residual risks

- Component interaction tests are not included; current coverage focuses on service and validation units.
- Authentication state is intentionally in memory and is lost on page reload, matching the existing MVP behavior.
- Slack destination validation is intentionally minimal and does not verify a live webhook.

## Review result

The refactor is acceptable for the approved MVP after the passing frontend build, type check, and unit tests. Live provider behavior remains outside simulated frontend coverage.
