---
name: testing-validation
description: Define risk-based test strategies, exercise edge cases, and produce reproducible evidence for functional and integration behavior.
---

# Testing and Validation

Use this skill throughout delivery, beginning with acceptance criteria and ending with independent milestone review.

## Workflow

1. Convert each acceptance criterion into one or more test cases.
2. Prioritize cases by user impact, likelihood, uncertainty, and irreversibility.
3. Cover the happy path and boundary cases: malformed input, empty state, duplicates, retries, timeouts, partial failure, and restart/recovery.
4. Cover authorization, ownership isolation, secret handling, and unsafe logging.
5. Separate unit, contract, integration, end-to-end, accessibility, and manual exploratory checks.
6. Use deterministic fixtures and test doubles for unavailable external systems; label simulated coverage clearly.
7. Run the smallest relevant checks first, then broaden only when failures or risk justify it.
8. Preserve exact commands, inputs, environment assumptions, and results.
9. Compare observed behavior with the acceptance criterion and classify discrepancies.
10. Re-run failed cases after correction and add regression coverage for confirmed defects.

## Evidence standard

Every validation record must state:

- Claim or acceptance criterion tested.
- Preconditions and exact reproduction steps.
- Command or interaction performed.
- Expected and observed result.
- Environment or fixture assumptions.
- Pass, fail, blocked, or not applicable status.
- Link to defect, correction, or accepted-risk decision.

## Outputs

- `artifacts/validation-matrix.md`
- `artifacts/implementation/verification.md`
- `artifacts/reviews/<milestone>.md`
- Focused regression tests for fixed defects

A green test suite only proves the covered cases. Do not approve untested assumptions or claim live provider behavior from a mock-only test.
