# World Alerts

An alert-management MVP for important world events. Users define structured alerts, a deterministic event provider evaluates them, and email/Slack notification providers record delivery outcomes through a Redis-backed queue.

## Local development

Requirements: Node.js 22 (Node.js 26 is not currently supported because `better-sqlite3` is a native dependency).

```bash
nvm use
npm install
docker compose up -d redis
npm run build
npm test
npm run dev
```

Open `http://localhost:5173`.

Install dependencies from the repository root, not from `apps/api`. The repository uses npm workspaces.

Demo accounts:

- User: `user@example.com` / `user-password`
- Admin: `admin@example.com` / `admin-password`

## Known limitations

- Private windows within the same browser profile share the authentication cookie. Logging in as another account replaces the shared session, so use separate browser profiles or browsers when testing user and admin accounts simultaneously.

The default `PROVIDER_MODE=local` records deterministic provider results without network calls. To enable live delivery, copy `.env.example` to `.env`, set `PROVIDER_MODE=live`, provide SMTP and/or Slack configuration, and restart the API. Live delivery is not considered verified until a real credentialed integration test succeeds.

## Docker Compose

```bash
docker compose up --build
```

The API is available at `http://localhost:3000` and the web app at `http://localhost:5173`.
