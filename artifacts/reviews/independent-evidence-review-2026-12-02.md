# Independent Evidence-First Review

## Scope and method

Reviewed the current source, README, validation matrix, implementation verification,
reviews, prompt history, and tracked history on 2026-12-02. Re-ran the documented
Compose configuration check, Node 22 API test image build and test command, direct
frontend tests/type check/build, repository counts, and source searches for external
polling. This review did not treat a prior review's assertion as execution evidence.

## Findings

### IER-01 — Medium — prompt-history “current” test counts are stale

- **Reproduction:** Read `artifacts/prompt-history.md:20-24`; independently run
  `docker compose --profile test run --rm --no-deps api-test npm test`.
- **Expected:** A statement describing current validation should match the current
  test run.
- **Observed:** Prompt history says “Current backend validation is 18 suites / 65
  tests”; the reproducible Node 22 run reports **19 suites / 68 tests** and **9 web
  files / 39 tests**. The README and implementation verification have the newer
  counts, but the prompt-history statement remains contradictory.
- **Impact:** Reviewers cannot establish which evidence snapshot is authoritative;
  this is a documentation/provenance gap, not a demonstrated product failure.
- **Suggested correction:** Mark the 18/65 figure as historical with its date, or
  update the entry to the 19/68 result and link the exact command/output.

### IER-02 — Medium — the documented web build is not reproducible in the current checkout

- **Reproduction:** Run `npm run build --workspace @world-alerts/web`. The TypeScript
  phase passes, then Vite fails with `EACCES` removing
  `apps/web/dist/assets`. `stat` shows that directory is `root:root` mode 755,
  while the checkout user is `gaborkoji`.
- **Expected:** The README's documented build command should complete for the
  checkout user.
- **Observed:** It fails until ignored generated output is manually removed or
  ownership is repaired. The web tests and type check pass. The failure is caused by
  a prior container build leaving root-owned ignored artifacts, but no cleanup or
  clean-output step is documented.
- **Impact:** A fresh validation attempt after Compose/Docker use can fail despite
  source correctness, so the “build passed” claim is environment-dependent.
- **Suggested correction:** Keep build output outside the bind-mounted checkout or
  document a safe cleanup (`rm -rf apps/web/dist`), and verify the command from a
  clean checkout in CI.

### IER-03 — Low — validation artifacts mix historical and current counts without labels

- **Reproduction:** Compare `artifacts/reviews/qa-validation.md:15-16`,
  `artifacts/reviews/full-stack-integrity.md:11-13`, and
  `artifacts/reviews/backend-quality.md:90` with the current 19/68 and 39-test run.
- **Expected:** Historical evidence should identify its validation snapshot.
- **Observed:** These older reviews report 16/62, 15/58, or 37 frontend tests,
  while later documents present 19/68 and 39 as current. Some are clearly older
  review artifacts, but the tables do not consistently say “historical.”
- **Impact:** The repository overstates consistency of its evidence and makes
  regression comparison ambiguous.
- **Suggested correction:** Add validation dates/commit SHAs and explicitly label
  superseded counts in every review table.

## Accepted risks / deferred claims

### AR-01 — Accepted: host Node 26 cannot execute the root commands

`npm test`, `npm run build`, and `npm run lint` correctly stop at
`scripts/check-node.cjs` under the installed Node `v26.7.0`. This is consistent
with `README.md` and `docs/validation/implementation-verification.md`, which require
Node 22 and identify the native `better-sqlite3` limitation. The Node 22 Docker
test run passed 19 suites/68 tests and 9 web files/39 tests. Follow-up trigger:
supporting Node 26 or changing the documented host workflow.

### AR-02 — Accepted: external polling is not implemented

`artifacts/product/dynamic-topics-acceptance-criteria.md` and README explicitly
defer polling. Source inspection found topic URL/interval storage but no API fetch
or scheduler; only Slack delivery fetch and frontend SSE fallback polling exist.
This is an intentional scope boundary, not an implementation overclaim. Follow-up
trigger: any claim that configured topic APIs are polled or normalized.

### AR-03 — Accepted: live SMTP/Slack delivery is unverified

README, matrix, and QA review consistently say live credentials were unavailable.
Tests cover local providers and representative mappings, not real recipient delivery.
Follow-up trigger: any deployment or acceptance claim involving real delivery.

### AR-04 — Accepted: production readiness is not established

The README explicitly limits the deployment to a single-host demo and lists missing
managed database, secret-management, backup, rate-limiting, observability, and
multi-instance SSE/queue work. The passing local suite does not close those risks.
Follow-up trigger: use outside the stated local/demo environment.

## Readiness decision

**Conditionally ready for the documented local/demo scope.** The current Node 22
Docker test evidence is reproducible and the frontend tests/type check pass. Do not
call the repository fully independently validated until stale evidence is labeled
and the Docker-generated frontend build-output permission failure is addressed or
documented.
