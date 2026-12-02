---
name: technical-documentation
description: Produce accurate technical documentation, decision records, progress reports, assumptions, rejected approaches, and validation evidence.
---

# Technical Documentation

Use this skill continuously so the repository preserves how decisions were made and what was actually verified.

## Workflow

1. Identify the audience and purpose before writing: contributor setup, architecture, API usage, operations, review, or process evidence.
2. Read the source artifacts and implementation before making factual claims.
3. Label statements as confirmed fact, AI suggestion, human-approved decision, observed evidence, assumption, or open question.
4. Document setup and reproducible commands before describing outcomes.
5. Record decisions in ADR form: context, problem, options, decision, rationale, consequences, confidence, and reversal trigger.
6. Maintain milestone progress with completed work, evidence, blockers, changes in scope, and next exit criteria.
7. Record rejected approaches and corrected AI output when they explain important course corrections.
8. Link claims to files, commands, tests, screenshots, or review findings.
9. Remove stale or contradictory claims by flagging the discrepancy and reconciling it with the responsible agent.
10. Review documentation for missing failure behavior, undocumented assumptions, and claims that exceed available evidence.

## Outputs

- `README.md` for concise orientation and runnable setup.
- `artifacts/decision-log.md`
- `artifacts/plan.md`
- `artifacts/assumptions.md`
- `artifacts/prompt-history.md`
- `artifacts/implementation/`
- `artifacts/reviews/`
- `artifacts/validation-matrix.md`

Never invent results, integrations, requirements, or approvals. Documentation must distinguish what AI proposed, what a human accepted, and what the repository actually demonstrates.
