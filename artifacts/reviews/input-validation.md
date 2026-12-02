# Input Validation Review

## Scope

Reviewed login, alert creation, channel destinations, and administrator topic/source configuration at both the React form and API boundaries.

## Corrections

- Added shared email syntax validation to login and email alert destinations.
- Added HTTP/HTTPS URL validation to Slack destinations and topic API URLs.
- Added explicit empty-field validation for login, alert names/topics/keywords/destinations, and topic names/slugs.
- Added topic poll-interval bounds and credential-type/value consistency checks in the frontend, matching the existing backend limits.
- Added backend rejection of empty keyword values and malformed channel destinations; frontend-only validation is no longer trusted.

## Residual boundary

Email syntax validation checks a practical address shape, not mailbox existence or deliverability. SMTP/provider verification remains an external integration concern.

## Evidence

- Backend: 11 suites, 43 tests passed in Node 22 Docker.
- Frontend: 7 files, 28 tests passed.
- API/web production build passed.
