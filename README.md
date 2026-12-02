# World Alerts

An alert-management MVP for important world events. Users define structured alerts, a deterministic event provider evaluates them, and email/Slack notification providers record delivery outcomes through a Redis-backed queue.

## Local development

Requirements: Node.js 22.x. The repository enforces this version because `better-sqlite3` is a native dependency and its current version does not build on Node.js 26.

```bash
nvm use
npm install
docker compose up -d redis
npm run build
npm test
npm run lint
npm run dev
```

If Node.js 22 is not installed, install it with your version manager before running `npm install`. npm is configured to reject unsupported engine versions, and the project scripts stop before compiling or testing with another Node major version.

Open `http://localhost:5173`.

Install dependencies from the repository root, not from `apps/api`. The repository uses npm workspaces.

Demo accounts:

- User: `user@example.com` / `user-password`
- Admin: `admin@example.com` / `admin-password`

## Known limitations

- Private windows within the same browser profile share the authentication cookie. Logging in as another account replaces the shared session, so use separate browser profiles or browsers when testing user and admin accounts simultaneously.
- The backend requires Node.js 22 for the current native `better-sqlite3` dependency; Node.js 26 is not a supported test environment.
- External event polling and provider-specific payload mapping are deferred. The topic source fields are stored and validated, but the MVP does not yet fetch or normalize arbitrary external APIs.
- Email validation checks syntax only; it does not verify that a mailbox exists or that a message reaches its recipient.
- Queue recovery is durable at the SQLite pending-delivery record level and retries pending work at startup or duplicate-event reconciliation. A Redis outage still delays delivery until Redis is available again.
- Production startup rejects the default JWT secret and insecure authentication cookies. Set `JWT_SECRET` and `AUTH_COOKIE_SECURE=true` explicitly when `NODE_ENV=production`.

The default `PROVIDER_MODE=local` records deterministic provider results without network calls. To enable live delivery, copy `.env.example` to `.env`, set `PROVIDER_MODE=live`, provide SMTP and/or Slack configuration, and restart the API. For Gmail, use `SMTP_HOST=smtp.gmail.com`, port `587` (STARTTLS) or `465` (TLS), the Gmail address as `SMTP_USER`, and a Google App Password as `SMTP_PASSWORD`; 2-Step Verification must be enabled. `EMAIL_FROM` should be that account or an authorized Gmail alias. OAuth2 is not currently configured. Live delivery is not considered verified until a real credentialed integration test succeeds.

Current validation evidence is tracked in [`artifacts/validation-matrix.md`](artifacts/validation-matrix.md), [`artifacts/reviews/qa-validation.md`](artifacts/reviews/qa-validation.md), and [`docs/validation/implementation-verification.md`](docs/validation/implementation-verification.md).

## Docker Compose

```bash
docker compose up --build
```

The API is available at `http://localhost:3000` and the web app at `http://localhost:5173`.
