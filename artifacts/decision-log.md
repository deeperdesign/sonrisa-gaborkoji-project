# Decision Log

## D-001 — Begin with a discovery baseline

- **Status:** Accepted
- **Decision:** Do not implement application code until the brief is decomposed into scope, assumptions, acceptance criteria, and a first vertical slice.
- **Reason:** The assignment evaluates reasoning and course correction as heavily as the finished product.
- **Evidence:** Original challenge brief requires a plan before building and transparent process artifacts.
- **Reversal trigger:** None; later milestones may refine the baseline without bypassing it.

## D-002 — Separate event intake from notification delivery

- **Status:** Proposed
- **Decision:** Treat event intake, rule evaluation, notification orchestration, and channel delivery as separate concerns.
- **Reason:** This supports testability and future notification channels without coupling domain rules to provider APIs.
- **Alternatives rejected:** A single provider-specific notification flow would make future channels and failure behavior harder to reason about.
- **Validation needed:** Architecture contract and adapter tests.

## D-003 — Use deterministic external boundaries for the first slice

- **Status:** Proposed
- **Decision:** Use normalized fixtures and test doubles unless real provider credentials and executable integration checks are available.
- **Reason:** A provider name in configuration is not evidence that an integration works.
- **Validation needed:** Reproducible adapter contract tests and an explicit integration-status note.
