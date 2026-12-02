# Persistent Browser Authentication Design

## Status

**Proposed; implementation not started.**

## Ownership and agent handoff

1. **Product Architect** — confirm the user journey, security expectations, and bounded MVP behavior.
2. **Solution Architect** — confirm the cookie/session contract, browser/API boundaries, and alternatives.
3. **Backend Developer** — implement cookie issuance, clearing, validation, CORS, and authentication helpers.
4. **Frontend Developer** — implement an authentication service that restores the session through `/me`, uses credentialed requests, and removes token state.
5. **QA Engineer** — independently validate refresh persistence, logout, expiry, unauthorized access, CSRF/CORS behavior, and ownership isolation.

## Problem

The current frontend keeps the JWT only in React state. A browser refresh clears that state, so the user must log in again. The current backend already validates signed JWTs and has server-side role and ownership checks.

## Confirmed constraints

- Preserve local credential verification and `user`/`admin` roles.
- Preserve signed JWT authorization semantics.
- Do not store authentication tokens in local storage or session storage.
- Preserve existing protected API behavior and ownership checks.
- Keep the change limited to browser session persistence; refresh tokens, SSO, and account management remain out of scope.

## Recommended flow

### Login

1. The frontend submits credentials to `POST /auth/login` with `credentials: 'include'`.
2. The backend verifies credentials.
3. The backend signs the existing short-lived JWT.
4. The backend sets an HttpOnly cookie named `world_alerts_session`.
5. The backend returns the safe authenticated user projection. The JWT is not returned to browser JavaScript.
6. The frontend stores only the non-sensitive user projection in React state.

### Session restore

1. On application startup, the frontend authentication service calls `GET /me` with `credentials: 'include'`.
2. The browser automatically sends the HttpOnly cookie.
3. The backend authentication guard reads and verifies the cookie.
4. If valid, `/me` returns the current user and the dashboard loads.
5. If missing, expired, malformed, or revoked by policy, the frontend displays the login screen without exposing token details.

### Authenticated requests

- The frontend API client always sends `credentials: 'include'`.
- It does not construct an `Authorization` header from browser-readable state.
- The backend guard supports the cookie transport as the primary browser path.
- A temporary Bearer-token compatibility path may be retained only if needed by existing non-browser clients; it must not be used by the frontend.

### Logout

1. The frontend calls `POST /auth/logout` with credentials included.
2. The backend clears the cookie using matching `Path`, `SameSite`, and `Secure` attributes.
3. The frontend clears user/dashboard state and returns to login.
4. Logout remains safe if the cookie is already absent or expired.

## Cookie contract

| Attribute | Proposed value | Rationale |
|---|---|---|
| Name | `world_alerts_session` | Application-specific and non-sensitive |
| `HttpOnly` | `true` | Prevent JavaScript token access |
| `SameSite` | `Lax` | Protect against cross-site cookie submission while supporting local same-site development |
| `Secure` | configurable; `false` for local HTTP, `true` in production HTTPS | Local Docker uses HTTP; deployed environments must use HTTPS |
| `Path` | `/` | Applies to API routes |
| `Max-Age` | `7200` seconds | Matches the current two-hour JWT lifetime |
| Value | signed JWT | Preserves the approved stateless JWT design |

The cookie must never contain a password, provider secret, or other sensitive payload beyond the signed JWT claims already required for authorization.

## API contract changes

### `POST /auth/login`

Request remains:

```json
{
  "email": "user@example.com",
  "password": "user-password"
}
```

Response becomes:

```json
{
  "user": {
    "id": "demo-user",
    "email": "user@example.com",
    "role": "user"
  }
}
```

The response must not expose `accessToken`. The session is established through `Set-Cookie`.

### `GET /me`

- Requires the HttpOnly session cookie.
- Returns the safe current-user projection.
- Returns `401` when the cookie is missing, invalid, expired, or references a missing user.

### `POST /auth/logout`

- Clears the session cookie.
- Returns `204` or `{ "status": "signed_out" }`; choose one consistently during implementation.
- Does not reveal whether a prior cookie existed.

## CORS and CSRF controls

- Configure an explicit frontend origin instead of wildcard CORS when credentials are enabled.
- Set `credentials: true` on the backend CORS configuration.
- Send `credentials: 'include'` on frontend requests.
- Keep `SameSite=Lax` and `Secure=true` outside local HTTP development.
- Validate the request `Origin` for state-changing authenticated routes when an explicit deployed origin is configured.
- Do not claim full cross-site CSRF protection from CORS alone. A later cross-site deployment requiring `SameSite=None` must add a dedicated CSRF token strategy before approval.

## Alternatives considered

### Alternative A — HttpOnly cookie containing the existing JWT (recommended)

- **Advantages:** Smallest change, preserves approved JWT architecture, survives refresh, avoids token exposure to JavaScript, no new persistence table or Redis dependency.
- **Costs:** Cookie-authenticated state-changing requests require CSRF discipline; JWT revocation remains bounded by expiry.

### Alternative B — Opaque session ID cookie with server-side sessions

- **Advantages:** Immediate revocation, smaller browser cookie, straightforward logout semantics.
- **Costs:** Requires a durable session store and lifecycle policy; using Redis as the session source expands infrastructure responsibility; SQLite sessions add schema, cleanup, and concurrency work not required by the MVP.

**Recommendation:** Alternative A. It is the smallest defensible change to the approved architecture and directly solves refresh persistence.

## Implementation plan

1. Add backend cookie configuration and an authentication cookie helper.
2. Update login to set the cookie and return only the user projection.
3. Update the authentication guard to read and verify the cookie.
4. Add logout endpoint and cookie-clearing helper.
5. Configure explicit credentialed CORS and environment-driven frontend origin.
6. Update frontend `ApiClient` to use `credentials: 'include'`.
7. Add frontend `AuthService.restoreSession()` and login/logout methods.
8. Restore the session on initial application load with loading and unauthenticated states.
9. Remove browser token state and Bearer-header construction from the frontend.
10. Add backend and frontend unit/integration tests.
11. Run an end-to-end Docker validation with login, refresh/session restore, logout, expired/invalid cookie, and unauthorized access.

## Acceptance criteria

- A successful login sets an HttpOnly session cookie.
- The login response contains no JWT access token.
- Refreshing the browser restores the authenticated user without another login.
- Protected requests work after refresh.
- Logout clears the cookie and protected requests return `401`.
- Invalid or expired cookies return `401` and show the login screen.
- User/admin roles and ownership checks remain unchanged.
- Frontend JavaScript cannot read the session token.
- Credentialed CORS is restricted to the configured frontend origin.
- Tests cover login, cookie issuance, guard extraction, logout, session restoration, unauthorized state, and cookie attributes.

## Open approval gate

The recommended design requires confirmation before implementation of:

1. Two-hour persistent cookie lifetime matching the JWT lifetime.
2. `SameSite=Lax` with local `Secure=false` and production `Secure=true`.
3. `POST /auth/logout` as the logout contract.
4. Origin validation for state-changing requests when a configured frontend origin is present.
