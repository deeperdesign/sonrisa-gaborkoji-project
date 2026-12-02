# Feature Design & Build AI Team

This repository uses a small, review-oriented Copilot team for taking the vague alerting brief to a working, evidenced implementation.

## Team

| Agent | Primary responsibility | Main outputs |
|---|---|---|
| `feature-lead` | Scope, sequencing, handoffs, evidence | Plan, assumptions, decision log, prompt history |
| `product-analyst` | Users, requirements, domain rules | Journeys, prioritized requirements, acceptance criteria |
| `solution-architect` | Boundaries, contracts, reliability | Domain model, architecture, test strategy |
| `build-engineer` | Vertical-slice implementation | Product code, focused tests, setup and verification notes |
| `validation-reviewer` | Independent challenge and verification | Validation matrix, milestone review, findings |

## Recommended sequence

1. `feature-lead` establishes the plan and evidence structure.
2. `product-analyst` frames the problem and acceptance criteria.
3. `solution-architect` designs the smallest defensible slice.
4. `build-engineer` implements only the approved slice.
5. `validation-reviewer` independently tests, challenges, and reports.
6. `feature-lead` decides corrections, accepted risks, and the next milestone.

Agents may be used in parallel only for independent outputs. Any implementation decision that affects another artifact must be reconciled in `artifacts/decision-log.md`.

## Shared working agreement

- Facts, assumptions, decisions, and observations are distinct.
- AI output is a proposal until checked.
- External integrations require explicit credentials/configuration or deterministic test doubles.
- Every milestone has a written exit criterion and reproducible validation.
- Keep the vertical slice small; defer breadth explicitly.

## Artifact layout

```text
artifacts/
  architecture/
  implementation/
  product/
  reviews/
  assumptions.md
  decision-log.md
  plan.md
  prompt-history.md
  validation-matrix.md
```

The `.github/skills/` directory contains reusable methods for planning, vertical-slice design, evidence-first validation, and process capture.
