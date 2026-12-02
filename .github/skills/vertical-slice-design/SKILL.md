---
name: vertical-slice-design
description: Design a demonstrable end-to-end feature slice with explicit domain boundaries, contracts, adapters, and test seams.
---

# Vertical Slice Design

Use this skill after product framing and before broad implementation.

## Method

- Trace one real user journey from input through persistence, matching, delivery, and administration.
- Separate event detection, rule evaluation, notification orchestration, and channel delivery.
- Define entities, invariants, lifecycle states, idempotency keys, and error semantics.
- Put channel-specific behavior behind a narrow adapter contract.
- Prefer deterministic fixtures and test doubles when external systems are unavailable.
- Identify what is deliberately deferred and why.

## Output locations

- `artifacts/architecture/context.md`
- `artifacts/architecture/domain-model.md`
- `artifacts/architecture/contracts.md`
- `artifacts/architecture/test-strategy.md`
