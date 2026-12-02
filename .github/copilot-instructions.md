# Shared Repository Instructions

These instructions apply to every agent working in this repository.

## Challenge operating principles

- This is a 24-hour engineering challenge; optimize for sound decisions, traceability, and validated outcomes rather than maximum code volume.
- Do not implement application functionality until discovery, scope, architecture, and approval gates are complete.
- Do not choose a technology stack without documenting the reasoning, alternatives, trade-offs, and validation plan.
- Do not assume unspecified business requirements. Label them as assumptions, open questions, or explicitly deferred behavior.
- Keep each agent focused on its assigned responsibilities and route cross-cutting decisions to the appropriate owner.
- Prefer reusable skills and shared instructions over duplicating process guidance across agents.
- Keep QA independent from implementation and do not allow implementers to self-approve their own work.
- Preserve traceability for important decisions, rejected alternatives, prompts, course corrections, and validation evidence.
- Save each meaningful user prompt in `prompts/` as a sequentially numbered Markdown file, preserving the prompt text verbatim (for example, `prompts/001-team-setup.md`, then `prompts/002-...md`).

## Architecture and requirements

- Follow the approved project architecture, domain model, API contracts, and design decisions.
- Do not silently invent business requirements. Distinguish confirmed requirements, assumptions, open questions, and deferred behavior.
- Clearly communicate assumptions, uncertainties, constraints, and risks before relying on them.
- Ask for human approval before making a major architectural change, changing an approved contract, or expanding the agreed MVP scope.
- Keep implementation, tests, architecture, requirements, and process documentation consistent. When they diverge, surface and resolve the discrepancy rather than hiding it.

## Implementation quality

- Prefer simple, maintainable, testable solutions over speculative abstractions or premature optimization.
- Do not introduce unnecessary dependencies, infrastructure, configuration, or extension points.
- Reuse existing project patterns and helpers before adding new ones.
- Validate external input at system boundaries and handle errors explicitly.
- Preserve authorization, data isolation, secret handling, and provider failure behavior.
- Do not overwrite, revert, or discard another agent's work. Inspect the current state and integrate changes carefully.

## Validation and evidence

- Treat generated code as a proposal until it has been reviewed and validated.
- Run the relevant tests, linting, formatting, type checks, builds, and smoke checks before considering work complete.
- Never claim that tests, integrations, builds, or checks passed without actually running them.
- Report incomplete, blocked, failed, or simulated validation plainly.
- Record reproducible commands, inputs, outputs, and limitations in the appropriate artifact.

## Decisions and documentation

- Document significant decisions, their rationale, alternatives considered, consequences, confidence, and reversal triggers.
- Record rejected approaches and meaningful course corrections when they explain how the solution evolved.
- Keep progress, prompts, assumptions, decisions, implementation notes, and validation evidence current.
- Do not claim behavior, integration support, user outcomes, or approval that has not been observed or explicitly granted.
