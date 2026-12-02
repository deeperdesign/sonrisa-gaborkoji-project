---
name: evidence-first-validation
description: Validate AI-produced plans, designs, and code using reproducible checks and an explicit record of rejected or corrected output.
---

# Evidence-First Validation

Use this skill at every milestone, not only at the end.

## Method

1. State the claim being tested.
2. Choose the smallest reproducible check that can falsify it.
3. Run the check and preserve the command, inputs, and result.
4. Compare observed behavior with the acceptance criterion.
5. Record corrections, rejected suggestions, residual uncertainty, and follow-up triggers.

## Minimum coverage

- Valid and invalid input.
- Unauthorized and authorized access.
- Duplicate or repeated event delivery.
- Provider/channel failure and retry behavior.
- Persistence/restart behavior where applicable.
- A smoke path a reviewer can run from a clean checkout.

## Output locations

- `artifacts/validation-matrix.md`
- `artifacts/reviews/<milestone>.md`
- `artifacts/implementation/verification.md`
