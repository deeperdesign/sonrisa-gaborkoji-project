---
name: code-review
description: Critically review generated code for correctness, security, maintainability, and contract compliance, with evidence-based blocking decisions.
---

# Code Review

Use this skill for independent review of generated or human-written changes before accepting a milestone.

## Workflow

1. Read the relevant requirements, acceptance criteria, architecture, API contracts, and decision log.
2. Inspect the complete change and its affected call sites, not just the changed lines.
3. Trace normal, invalid, unauthorized, duplicate, timeout, and failure paths.
4. Check input validation, authorization, data isolation, secret handling, logging, error propagation, and unsafe defaults.
5. Check correctness of state transitions, idempotency, transaction boundaries, retries, and resource cleanup.
6. Check maintainability: cohesion, duplication, naming, complexity, test seams, and coupling to providers.
7. Verify tests prove behavior rather than merely executing lines or asserting implementation details.
8. Reproduce important concerns with a focused test, command, request, or minimal case.
9. Classify findings:
   - **Blocker:** unsafe, incorrect, contract-breaking, or release-preventing.
   - **High:** likely user-impacting or difficult-to-detect failure.
   - **Medium:** meaningful defect or maintainability risk with bounded impact.
   - **Low:** improvement that does not block the milestone.
10. Re-review corrections and record residual risks.

## Required finding format

For each issue include severity, location, violated expectation, reproduction or evidence, impact, and recommended correction. Separate confirmed findings from questions and improvement suggestions.

## Outputs

- `artifacts/reviews/<milestone>.md`
- Regression tests for confirmed defects where appropriate.
- `artifacts/decision-log.md` updates for accepted risks or required design decisions.

Never approve code because it was produced by an AI agent, because it looks plausible, or because only happy-path tests pass. Approval requires evidence against the agreed scope.
