# World Alerts

World Alerts is a demonstrable alert-management MVP for important world events. Users define structured alerts for database-backed event topics, choose email and/or Slack notification channels, and review delivery history. Administrators manage topics, submit deterministic demo events, and inspect operational activity.

The application is intentionally a local/demo MVP. It uses SQLite as the durable store, Redis/BullMQ for background delivery work, NestJS for the API, React/Vite for the web interface, and nginx to serve the production web build.

## Authorship and AI Assistance

This project was developed using **Human-directed, AI-assisted development.**
The human developer, deeperdesign, directed the product decisions, architecture,
implementation scope, reviews, corrections, and validation. AI assistance was
used to support research, drafting, coding, testing, and documentation under
human direction and review. AI tools are not project authors or copyright holders.

## Architecture

World Alerts is a small full-stack TypeScript application composed of a React/Vite
single-page web client, an nginx web runtime, a NestJS HTTP API, SQLite persistence,
and Redis-backed background delivery processing.

```text
Browser
  |
  | static assets
  v
nginx web runtime
  |
  | React/Vite single-page application
  | REST/JSON, session cookie, and SSE delivery updates
  |
  v
NestJS API
  |-- authentication and role authorization
  |-- alert, topic, event, and delivery application services
  |-- OpenAPI/Swagger documentation at /docs
  |
  |-- SQLite: users, sessions, topics, alerts, events, matches, deliveries
  |
  `-- BullMQ queue -> Redis -> notification worker
                              |-- local deterministic provider
                              |-- SMTP email provider
                              `-- Slack webhook provider
```

### Web application: React and Vite

The frontend is a React single-page application built with Vite. It provides
separate user and administrator workflows, calls the NestJS REST API through the
typed API client, and listens to the authenticated Server-Sent Events (SSE)
stream for delivery-status updates. Vite provides fast development reloads and
produces the static production assets; it is not the production application
server.

In development, Vite serves the frontend directly for fast local feedback. In
the Docker Compose runtime, the multi-stage `Dockerfile.web` builds the Vite
assets and the nginx runtime image serves them as static files with SPA fallback
routing. nginx listens on container port 80 and Compose exposes it on host port
5173.

### API: NestJS

The backend is a NestJS application running on Node.js. Resource-focused
controllers define the HTTP boundary for authentication, alerts, topics,
deliveries, health, and administration. Application services contain business
rules such as ownership, role checks, event matching, deduplication, and delivery
orchestration. DTOs and validation pipes protect the boundary, while the global
exception filter returns structured API errors. Swagger generates the REST
contract at `/docs` and `/openapi.json`.

### Persistence: SQLite

SQLite is the durable source of truth for this demo. It stores users and
sessions, topics, user alerts, normalized events, alert matches, delivery
records, and provider metadata. The API reads and writes this state directly
through the database service. The database file is persisted through the
configured `DATABASE_PATH` or the Compose volume, so restarting Redis does not
replace or lose the recorded domain state.

### Background delivery: Redis and BullMQ

Event ingestion and alert matching create durable delivery records, then submit
pending work to a BullMQ queue. Redis is the queue broker and BullMQ provides
background job processing, bounded provider calls, and recovery of pending
delivery work. Redis is not the source of truth: if queue submission is
unavailable, the API reports the failure and the pending delivery remains
observable in SQLite for recovery or operational inspection.

### Notification providers

Notification delivery uses a provider interface and registry rather than
coupling domain logic to a single channel. The current adapters are deterministic
local delivery, SMTP email, and Slack incoming webhooks. Adding a future channel
means implementing the provider contract and registering it; alert matching and
the delivery data model do not need to know provider-specific protocol details.

### Runtime boundaries and deferred integrations

The current MVP accepts normalized events through the administrative API and does
not poll external event sources. A dedicated EventSource adapter and external
polling remain deferred. The REST API and SSE stream are separate interfaces:
SSE is used only for live delivery updates, while REST/OpenAPI is the canonical
request/response contract. Retention and persisted retry-state policy beyond the
current bounded queue/provider handling are also deferred.

## Features

- User-owned alerts with create, edit, enable/disable, and delete lifecycle operations.
- Structured alert criteria:
  - Keywords
  - Location
  - Minimum severity
  - Market symbol
  - Minimum percentage change
- Multiple notification channels per alert:
  - Email
  - Slack incoming webhook
- Provider abstraction with deterministic local mode and optional live SMTP/Slack mode.
- Database-backed topic management for administrators.
- Deterministic demo-event submission for breaking news, market movements, and natural disasters.
- Durable delivery records, provider status, delivery metadata, and authenticated live updates.
- Administrator inspection of users, alerts, processed events, matches, and delivery summaries.
- Cookie-based authentication with separate user and administrator roles.

## Requirements

- Node.js 22.x
- npm 10 or newer
- Docker and Docker Compose

Node.js 22 is required because the project uses the native `better-sqlite3` dependency. The repository enforces the supported Node version before build, development, test, and lint commands.

## Configuration

Copy the example configuration when running the API directly:

```bash
cp .env.example .env
```

Important settings:

| Variable | Purpose | Local default |
| --- | --- | --- |
| `JWT_SECRET` | Signs authentication tokens | Replace for any shared or deployed environment |
| `PROVIDER_MODE` | `local` for deterministic results or `live` for network delivery | `local` |
| `PROVIDER_TIMEOUT_MS` | SMTP/Slack provider timeout | `10000` |
| `DATABASE_PATH` | SQLite database path | `./data/alerts.sqlite` |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379` |
| `WEB_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |
| `AUTH_COOKIE_SECURE` | Set `true` when served over HTTPS | `false` |
| `SOURCE_CREDENTIAL_KEY` | Secret used for stored topic-source credentials | Empty locally |

The default `PROVIDER_MODE=local` does not make network calls. It records deterministic provider outcomes for repeatable development and testing.

### Live Gmail delivery

Set `PROVIDER_MODE=live` and configure:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-account@gmail.com
SMTP_PASSWORD=your-google-app-password
EMAIL_FROM=your-account@gmail.com
```

Gmail requires 2-Step Verification and an App Password. A normal Gmail password is not supported. Port `587` uses STARTTLS; port `465` can be used for TLS. OAuth2 is not implemented. Live delivery is not considered verified until a real credentialed integration test succeeds.

### Live Slack delivery

Use a Slack incoming webhook URL in an alert channel. The API accepts HTTPS Slack webhook URLs hosted on Slack webhook domains and rejects arbitrary internal URLs.

## Development mode

### Option A: run the API and web app from Node

Install dependencies from the repository root:

```bash
nvm use
npm install
docker compose up -d redis
npm run dev
```

The API runs at `http://localhost:3000` and the web app runs at `http://localhost:5173`.

The development command starts both workspace processes concurrently:

- NestJS API with watch mode
- Vite development server

Open `http://localhost:5173` in a browser.

The interactive Swagger documentation is available at `http://localhost:3000/docs`, and the
machine-readable OpenAPI document is available at `http://localhost:3000/openapi.json`.
Swagger documents the current unversioned REST routes used by this demo. The separate SSE
delivery stream is documented as an event-stream endpoint rather than a GraphQL subscription.

### Option B: run the complete stack with Compose

```bash
docker compose up --build
```

Compose starts Redis, the API, and the web app. The web container serves the built Vite assets through nginx rather than running a development server. Healthchecks ensure Redis is ready before the API starts, the API can reach SQLite and Redis before the web app starts, and the web container serves its assets.

After startup, open [`http://localhost:3000/docs`](http://localhost:3000/docs) to explore the
API contract. The JSON contract can be downloaded from
[`http://localhost:3000/openapi.json`](http://localhost:3000/openapi.json).

Stop the stack without removing persistent data:

```bash
docker compose down
```

To remove the local SQLite and Redis volumes as well:

```bash
docker compose down -v
```

## Demo accounts

Local development seeds demo accounts on first database initialization:

| Role | Email | Password |
| --- | --- | --- |
| User | `user@example.com` | `user-password` |
| Administrator | `admin@example.com` | `admin-password` |

Use separate browser profiles or browsers when testing both accounts at the same time. Authentication uses a browser cookie, so sessions in the same browser profile share the cookie.

Production does not seed these demo accounts by default. If a first administrator is needed, set
`SEED_DEMO_USERS=true`, `BOOTSTRAP_ADMIN_EMAIL`, and `BOOTSTRAP_ADMIN_PASSWORD` explicitly in the
deployment environment. Keep `SEED_DEMO_USERS=false` after bootstrap.

## Usage flow

### User workflow

1. Sign in with the demo user account.
2. Select an active topic.
3. Give the alert a name.
4. Add one or more structured criteria.
5. Add one or more email or Slack notification channels.
6. Create the alert.
7. Edit the alert later, enable or disable it, or remove it.
8. Review delivery history and live delivery-status updates.

The user can only manage their own alerts. Alert destinations are visible to the owning user but are not exposed in administrator projections.

### Administrator workflow

1. Sign in with the demo administrator account.
2. Create, edit, enable/disable, or delete topics.
3. Select a topic and submit its deterministic demo event.
4. Inspect users, configured alerts, processed events, alert matches, and delivery summaries.
5. Use the inspection information to verify matching and delivery behavior.

Administrators cannot create or delete user alerts. They may enable or disable existing alerts as an operational control. Topic-source configuration is stored and validated, but the current MVP does not poll configured external APIs.

## Testing and validation

Run the complete reproducible test suite in the Node 22 Docker test image:

```bash
docker compose --profile test build api-test
docker compose --profile test run --rm api-test npm test
```

The HTTP integration suite can be run independently with the Docker-backed API test image:

```bash
docker compose build api-test
docker compose --profile test run --rm api-test npm run test:integration
```

Run type checks:

```bash
docker compose --profile test run --rm api-test npm run lint
```

Build both workspaces:

```bash
npm run build
```

When the Compose stack is running, verify the generated API contract:

```bash
curl --fail http://localhost:3000/openapi.json
```

The canonical contract decision and refactoring plan are recorded in
[`docs/architecture/api-contract.md`](docs/architecture/api-contract.md).

The latest validated suite contains:

- Backend: 19 Jest suites and 76 tests, including HTTP integration coverage
- Frontend: 9 Vitest files and 41 tests

Administrator event-ingestion responses include `queueFailures` when a durable delivery intent
could not be submitted to Redis. Such intents remain pending for recovery rather than being
reported as successfully queued.

Validation evidence is maintained in:

- [`artifacts/validation-matrix.md`](artifacts/validation-matrix.md)
- [`artifacts/reviews/qa-validation.md`](artifacts/reviews/qa-validation.md)
- [`docs/validation/implementation-verification.md`](docs/validation/implementation-verification.md)

## Deployment

The repository includes Dockerfiles and Compose configuration for a small single-host deployment.

1. Copy the repository to the deployment host.
2. Create a deployment `.env` file and set production values:

   ```dotenv
   NODE_ENV=production
   JWT_SECRET=<long-random-secret>
   AUTH_COOKIE_SECURE=true
   SEED_DEMO_USERS=true
   BOOTSTRAP_ADMIN_EMAIL=<initial-admin-email>
   BOOTSTRAP_ADMIN_PASSWORD=<initial-admin-password>
   WEB_ORIGIN=https://alerts.example.com
   VITE_API_URL=https://api.example.com
   PROVIDER_MODE=live
   ```

3. Configure SMTP and/or Slack values if live delivery is required.
4. Put the web/API endpoints behind HTTPS using a reverse proxy or load balancer.
5. Start the stack:

   ```bash
   docker compose up --build -d
   ```

6. Verify readiness:

   ```bash
   curl --fail http://localhost:3000/ready
   curl --fail http://localhost:5173/
   ```

Persistent application state is stored in the Compose `api-data` volume, and Redis state is stored in `redis-data`. Back up the SQLite database volume and protect environment files because they may contain authentication, SMTP, Slack, and source-credential secrets.

`JWT_SECRET` must be at least 32 characters in production. After the initial administrator is
created, set `SEED_DEMO_USERS=false` and redeploy; the existing administrator remains in SQLite.

This deployment shape is suitable for the challenge/demo application. A production deployment would additionally need a managed database, secret manager, centralized logs/metrics, backup/restore procedures, rate limiting, and a reviewed multi-instance SSE/queue strategy.

## Explicit limitations and deferred scope

The following limitations are intentional and must not be interpreted as implemented capabilities:

- **External event polling and a dedicated `EventSource` adapter remain deferred.** The current application accepts validated normalized events through the administrator-controlled demo/manual path. Topic API URLs and source metadata can be stored and validated, but the application does not fetch arbitrary external APIs, schedule polling, or map provider-specific payloads.
- **Retention and persisted retry-state policy remain deferred.** The application records delivery lifecycle information and provides bounded queue/provider failure handling, but it does not claim a configurable 30-day retention policy or a fully implemented persisted `retry_pending` policy.
- Live SMTP and Slack delivery has not been verified with production credentials.
- Email validation checks address syntax only; it cannot prove mailbox existence or recipient delivery.
- Redis is required for background delivery work. If Redis is unavailable, durable pending delivery records remain recoverable, but delivery is delayed until Redis returns.
- Event persistence and Redis queue submission are not a transactional outbox. The API reports `queueFailures` and recovery requeues durable pending rows, but a full outbox/reconciliation worker remains deferred.
- The current deployment is a single API instance. SSE publication is in-process; multi-instance fan-out requires an additional shared transport.
- No full browser accessibility, responsive-layout, or cross-browser audit has been completed.
- The current native dependency stack is validated in Node.js 22 Docker images; Node.js 26 is unsupported.

## Repository structure

```text
apps/api/                 NestJS API, SQLite persistence, queue, providers
apps/web/                 React/Vite user and administrator interface
artifacts/                Plans, decisions, validation, and review evidence
docs/                     Architecture, planning, and validation documentation
prompts/                  Sequential challenge prompt records
.github/agents/           Repository custom Copilot agents
.github/skills/           Repository reusable Copilot skills
docker-compose.yml        Local and deployment Compose stack
Dockerfile.api            API runtime image
Dockerfile.api.test       Reproducible test image
Dockerfile.web            Web runtime image
```
