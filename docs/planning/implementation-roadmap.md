# Implementation Roadmap

**Status:** Approved roadmap direction; implementation must wait for explicit authorization to begin.

## Milestone 0 — Confirm discovery baseline

- **Objective:** Confirm MVP scope, architecture direction, technology stack, identity model, provider strategy, and operational policies.
- **Deliverables:** Approved or revised requirements, scope, architecture, and ADR statuses.
- **Dependencies:** Current discovery documents.
- **Responsible agent:** Product Architect; human approval required.
- **Acceptance criteria:** No P0 ambiguity remains unowned; all decisions are approved, rejected, or explicitly deferred.
- **Validation strategy:** Cross-document consistency review and decision-log check.

## Milestone 1 — Establish the approved stack and runnable skeleton

- **Objective:** Create a clean-checkout runnable shell using the approved TypeScript/NestJS/React/Vite/SQLite/Docker Compose/Redis direction.
- **Deliverables:** Technology ADR, project skeleton, configuration approach, test runner, local startup path.
- **Dependencies:** Milestone 0 and explicit implementation authorization.
- **Responsible agent:** Product Architect with Backend Developer and Frontend Developer.
- **Acceptance criteria:** A documented command starts the project and a minimal test/check command runs.
- **Validation strategy:** Clean-checkout smoke test; no application feature work beyond the skeleton.

## Milestone 2 — Implement domain and persistence

- **Objective:** Implement users/roles, alerts, channels, normalized events, matches, deliveries, and attempts.
- **Deliverables:** Models, migrations, constraints, repositories/services, domain and persistence tests.
- **Dependencies:** Approved domain model, API contracts, stack, and identity approach.
- **Responsible agent:** Backend Developer.
- **Acceptance criteria:** Valid lifecycle operations work; invalid states, ownership, and delivery uniqueness are enforced.
- **Validation strategy:** Unit, persistence, migration, and authorization tests.

## Milestone 3 — Implement event evaluation and providers

- **Objective:** Complete the end-to-end processing path using deterministic event input and provider adapters.
- **Deliverables:** Fixture/source adapter, matching logic, orchestration, EmailProvider, SlackProvider, delivery history.
- **Dependencies:** Milestone 2 and approved provider contract.
- **Responsible agent:** Backend Developer.
- **Acceptance criteria:** Matching creates one delivery per selected channel; non-matches do not; duplicates are idempotent; failures are visible.
- **Validation strategy:** Provider contract tests, duplicate-event tests, failure/retry tests, end-to-end smoke path.

## Milestone 4 — Implement user and admin UI

- **Objective:** Expose the approved alert lifecycle and operational views.
- **Deliverables:** Alert screens, destination/channel configuration, delivery status, admin screens, UI tests.
- **Dependencies:** Stable API contracts and working backend path.
- **Responsible agent:** Frontend Developer.
- **Acceptance criteria:** User and admin journeys work with loading, empty, validation, failure, and unauthorized states.
- **Validation strategy:** Component/interaction tests, accessibility checks, responsive review, API integration tests.

## Milestone 5 — Independent validation and correction

- **Objective:** Challenge the complete slice and resolve high-risk findings.
- **Deliverables:** Validation matrix, defect reports, regression tests, accepted-risk decisions, review report.
- **Dependencies:** Milestones 2–4.
- **Responsible agent:** QA Engineer and Validation Reviewer; implementers do not self-approve.
- **Acceptance criteria:** Clean-checkout smoke path is reproducible; blocker/high findings are fixed or explicitly accepted by a human.
- **Validation strategy:** Risk-based functional, integration, authorization, security, accessibility, and failure-path checks.

## Milestone 6 — Evidence and submission packaging

- **Objective:** Make the process and final deliverables easy to evaluate.
- **Deliverables:** README/setup, progress reports, prompt history, ADRs, screenshots/evidence if useful, meaningful milestone commits.
- **Dependencies:** Validation results and accepted scope.
- **Responsible agent:** Technical Writer and Feature Lead.
- **Acceptance criteria:** Every major claim has evidence; rejected approaches and course corrections are visible; no documentation contradicts implementation.
- **Validation strategy:** Documentation audit and clean-checkout reproduction.

## 24-hour prioritization

Protect Milestones 0–3 and a narrow Milestone 4 over live external integrations, rich administration, or advanced scheduling. If time is constrained, keep deterministic providers and reduce UI breadth rather than hiding unverified behavior.
