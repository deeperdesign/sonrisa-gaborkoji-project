# ADR-0010: Persist browser authentication with an HttpOnly JWT cookie

- **Status:** Confirmed by user; implementation authorized
- **Context:** The frontend currently holds the JWT only in React memory, so a browser refresh loses authentication state. The approved authentication model is local credentials plus signed JWTs and server-side role/ownership checks.
- **Problem:** The application needs refresh persistence without exposing authentication tokens to browser JavaScript or introducing unnecessary session infrastructure.
- **Considered alternatives:** HttpOnly cookie containing the existing JWT; opaque cookie session backed by Redis; browser local/session storage.
- **Decision:** Set the existing short-lived JWT in an HttpOnly, SameSite=Lax cookie with a two-hour lifetime. The frontend restores state through `GET /me`, sends credentialed requests, and uses `POST /auth/logout` to clear the cookie.
- **Reasons:** This is the smallest change that satisfies persistence, preserves the approved JWT architecture, avoids local storage XSS exposure, and does not make Redis a durable session source.
- **Consequences:** Credentialed CORS must use an explicit origin. State-changing requests need cookie/CSRF discipline. JWT revocation remains bounded by expiry unless a future revocation mechanism is approved.
- **Validation:** Test cookie attributes, login/logout, session restoration after refresh, invalid/expired cookies, unauthorized requests, origin policy, and role/ownership isolation.
- **Reversal trigger:** A requirement for immediate revocation, multiple clients with server-managed sessions, or cross-site cookie deployment requiring `SameSite=None` would trigger reevaluation.
- **Approval status:** The two-hour lifetime, HttpOnly/SameSite/Secure/Path policy, `POST /auth/logout` contract, explicit credentialed CORS, and configured-origin validation are confirmed.
