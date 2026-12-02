---
name: requirements-analysis
description: Analyze vague business requirements, separate facts from assumptions, and define a bounded MVP with testable acceptance criteria.
---

# Requirements Analysis

Use this skill before architecture or implementation when the brief is incomplete, ambiguous, or expressed in business language.

## Workflow

1. Extract the source brief into confirmed facts without adding interpretation.
2. List users, stakeholders, goals, constraints, and observable outcomes.
3. Separate every statement into:
   - Confirmed requirement.
   - Assumption required to proceed.
   - Open question requiring clarification.
   - Explicitly deferred behavior.
4. Map the primary and failure user journeys.
5. Define Must/Should/Could/Won't scope for the first release.
6. Write acceptance criteria using observable Given/When/Then behavior.
7. Include invalid input, authorization, duplicate, unavailable dependency, and recovery cases.
8. Assign each assumption a confidence level and a validation method.
9. Review the proposed MVP for hidden business rules and remove unsupported behavior.

## Outputs

- `artifacts/product/brief-analysis.md`
- `artifacts/product/requirements.md`
- `artifacts/product/acceptance-criteria.md`
- `artifacts/assumptions.md`
- Updates to `artifacts/decision-log.md`

Never present an inferred business rule as confirmed. If an ambiguity materially changes scope, stop and request a decision or record it as an explicit assumption.
