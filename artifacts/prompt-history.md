# Prompt History

This log starts with the repository setup and discovery request. Add every meaningful prompt used during the challenge, including prompts that produced output later rejected or corrected.

## 2026-12-02 — Team setup

- **Purpose:** Establish reusable Copilot custom agents and skills for the feature-design challenge.
- **Outcome:** Added five agents, four skills, and a team working agreement under `.github/`.

## 2026-12-02 — Brief analysis

- **Purpose:** Analyze the original DOCX brief without implementing the application.
- **Outcome:** Created the discovery baseline: brief analysis, plan, assumptions, decision log, and initial acceptance criteria.
- **Constraint:** No application code was started.

## 2026-12-02 — Implementation, validation, and hardening

- **Purpose:** Record the subsequent implementation, product corrections, QA handoff,
  fixture investigations, security hardening, provider timeout work, duplicate-event
  handling, and reproducibility improvements.
- **Outcome:** The complete verbatim prompt records are maintained sequentially in
  `prompts/003-*.md` through `prompts/071-cycle-agent-team.md`. The 18-suite /
  65-test figure in this historical entry predates the current 19-suite / 76-test
  backend validation; current frontend validation is 9 files / 41 tests.
- **Recent corrections:** Admin-owned legacy alerts no longer receive deliveries; queue
  submission fails fast during Redis outages; admin destinations are redacted; Slack
  destinations are host-restricted; provider calls are bounded; concurrent duplicate
  events are reconciled; root tests cover both workspaces; Compose readiness is health-gated;
  admin inspection is available; users can edit, toggle, and configure multi-channel
  structured alerts. Retention/retry policy refinement and an explicit EventSource adapter
  remain deferred.

## 2026-12-02 — README and demo limitations

- **Purpose:** Replace the README with complete development, deployment, and user/admin usage guidance.
- **Outcome:** Documented the verified local and Compose workflows, configuration, deployment considerations, validation commands, repository structure, and explicit deferred limitations for external event polling/EventSource adapters and retention/retry-state policy.

## 2026-12-02 — Client acceptance audit

- **Purpose:** Check the repository against the client's required commits, prompt history, working evidence, and planned deliverables.
- **Outcome:** All four acceptance categories passed. The audit is recorded in `artifacts/reviews/client-acceptance-audit-2026-12-02.md`; documented demo limitations remain explicit.

## 2026-12-02 — API documentation investigation

- **Purpose:** Investigate whether OpenAPI or GraphQL should document the current API and identify required refactoring.
- **Outcome:** The agent team recommended incremental OpenAPI/Swagger documentation of the existing REST boundary. GraphQL was rejected for this MVP because it would introduce a second contract and substantial resolver/frontend migration. Findings are recorded in `artifacts/reviews/api-documentation-investigation-2026-12-02.md`.

## 2026-12-02 — OpenAPI implementation and controller refactor

- **Purpose:** Implement the approved OpenAPI path, standardize API boundary behavior, and refactor the monolithic controller around cohesive resource responsibilities.
- **Outcome:** Added Swagger UI/OpenAPI JSON, request DTOs, structured API errors, contract tests, resource controllers, README links, and Compose smoke evidence. GraphQL and API versioning remain deferred.

## 2026-12-02 — HTTP integration tests

- **Purpose:** Add repeatable HTTP integration coverage for the API after the OpenAPI/controller refactor.
- **Outcome:** Added a Docker-backed Nest/SQLite integration suite covering cookie authentication, owned alert lifecycle, role boundaries, admin destination redaction, and structured validation errors. The queue/provider boundary remains mocked.

## 2026-12-02 — README architecture documentation

- **Purpose:** Clearly explain the technologies, runtime boundaries, persistence, background processing, and notification-provider architecture.
- **Outcome:** Added an architecture section covering React/Vite, NestJS, SQLite, Redis/BullMQ, notification adapters, REST/OpenAPI, SSE, and deferred external polling and retention behavior.

## 2026-12-02 — Authorship and AI assistance

- **Purpose:** Formally document the human author and transparent AI-assisted development approach without changing licensing terms.
- **Outcome:** Added npm author metadata, README authorship disclosure, and a `NOTICE` file identifying the human copyright holder and AI assistance boundaries.

## 2026-12-02 — Docker dependency build resilience

- **Purpose:** Correct an `npm ETIMEDOUT` failure during `docker compose up --build` and inspect the accompanying transitive deprecation warnings.
- **Outcome:** Added BuildKit npm cache mounts and longer retry/timeout settings to the API, API test, and web images. The API and web images rebuilt successfully and the Compose stack reached healthy API/web status. The warnings were traced to transitive `better-sqlite3`, BullMQ, Jest, and Vitest dependencies.

## 2026-12-02 — npm warning audit

- **Purpose:** Check frontend and backend deprecation warnings and avoid introducing legacy implementation APIs.
- **Outcome:** Upgraded BullMQ to the current compatible major, upgraded jsdom to remove the frontend `whatwg-encoding` warning, and retained the Alpine-compatible better-sqlite3 release after validating that its newer major requires a native build toolchain unavailable in the production image. Remaining warnings are transitive dependencies of BullMQ, Jest/Vitest tooling, and better-sqlite3. Backend and frontend builds/tests passed in Docker.

## 2026-12-02 — Review finding corrections

- **Purpose:** Fix confirmed findings from the independent review recorded at commit `7e874c9`, one by one, while preserving manual commit control.
- **Outcome:** Added stable topic identity migration, effective-condition validation, frontend alert-form corrections, admin alert toggles, safer dashboard restoration, numeric topic polling mapping, provider-exception persistence, explicit queue-failure reporting, and production deployment hardening. Changes remain uncommitted by user request.

## 2026-12-02 — Production-hardening approval

- **Purpose:** Decide whether deployment findings should be implemented or documented as deferred.
- **Decision:** Implement the hardening now.
- **Evidence:** Added fail-closed production JWT validation, explicit Compose environment settings, nginx static web serving, SQLite/Redis readiness checks, and controlled production bootstrap-user seeding. Docker Compose and Node 22 test-image validation passed after correction.
