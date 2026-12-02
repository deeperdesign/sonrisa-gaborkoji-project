---
name: architecture-design
description: Evaluate architectural alternatives and document a maintainable, extensible design with explicit trade-offs and ADR decisions.
---

# Architecture Design

Use this skill after requirements analysis and before implementation.

## Workflow

1. Restate the approved MVP, quality attributes, constraints, and extension points.
2. Define system boundaries, actors, external dependencies, and ownership of responsibilities.
3. Model core entities, invariants, lifecycle states, and important transitions.
4. Propose at least two viable architectural alternatives for consequential decisions.
5. Compare alternatives against complexity, delivery risk, testability, operability, security, cost, and extensibility.
6. Select the smallest design that satisfies the approved scope.
7. Define contracts between UI, domain logic, persistence, background processing, and external providers.
8. Identify failure behavior, idempotency, retries, observability, authorization, and secret-management requirements.
9. Record each accepted decision as an ADR with context, decision, alternatives, consequences, confidence, and reversal triggers.
10. Review the design for speculative abstractions and remove extension points not justified by the requirements.

## Outputs

- `artifacts/architecture/context.md`
- `artifacts/architecture/domain-model.md`
- `artifacts/architecture/contracts.md`
- `artifacts/architecture/test-strategy.md`
- ADR entries in `artifacts/decision-log.md` or `artifacts/architecture/adr/`

Do not treat an architecture diagram as proof of feasibility. Identify the smallest executable slice that will validate the riskiest decisions.
