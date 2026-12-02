# AI Development Team Overview

This repository uses a role-based Copilot team to transform the vague alerting brief into a working, validated product while preserving the reasoning and evidence behind the work.

## Repository structure

```text
docs/
  planning/       Plans, scope, requirements, assumptions, and milestones
  architecture/  System context, domain model, contracts, and technical designs
  decisions/     Approved and proposed decision records
  validation/    Test strategy, validation matrix, findings, and evidence
  progress/      Milestone updates, handoffs, and course corrections
prompts/         Meaningful prompts used during AI-assisted development
```

The existing `artifacts/` directory contains the initial discovery baseline. New documents should use the structure above where possible, and existing artifacts should be migrated or linked rather than duplicated without a reason.

## Available agents

| Agent | Responsibilities | Typical outputs |
|---|---|---|
| **Product Architect** | Analyze ambiguity, identify assumptions and missing information, define MVP scope and acceptance criteria, propose architecture and technology choices, document decisions, and coordinate implementation planning. | Requirements, assumptions, MVP scope, acceptance criteria, architecture proposals, ADRs, implementation plan |
| **Backend Developer** | Implement backend functionality, database models and migrations, APIs, business logic, extensible notification providers, email and Slack integrations, and automated tests. | Backend code, migrations, API tests, provider tests, implementation notes |
| **Frontend Developer** | Implement alert-management and administration interfaces, integrate backend APIs, and ensure usability, accessibility, and responsive design. | Frontend code, UI tests, responsive/accessibility evidence, implementation notes |
| **QA Engineer** | Independently define and execute risk-based validation, identify functional/integration/security issues, challenge assumptions, and report reproducible defects. | Test strategy, validation matrix, defect reports, regression tests, review findings |
| **Technical Writer** | Maintain technical documentation, decision rationale, progress reports, validation results, and transparent AI-assisted development records. | Setup and architecture docs, ADRs, progress reports, prompt history, validation summaries |
| **Feature Lead** | Coordinate scope, sequencing, handoffs, decision logs, prompt history, and milestone evidence. | Plans, assumptions, decision log, milestone summaries, coordination decisions |
| **Product Analyst** | Convert the vague brief into user journeys, domain vocabulary, prioritized requirements, and measurable acceptance criteria. | Personas, journeys, requirements, acceptance criteria, risk register |
| **Solution Architect** | Design system boundaries, domain models, contracts, reliability concerns, and an extensible notification architecture. | Context diagrams, domain model, API/event contracts, test strategy |
| **Build Engineer** | Implement the approved vertical slice, focused tests, error handling, and configuration while preserving architecture and contracts. | Product code, tests, setup notes, verification notes |
| **Validation Reviewer** | Independently test and challenge the implementation, classify findings, and assess milestone readiness. | Review reports, validation evidence, accepted-risk records |

The first five roles are the requested core team. The additional roles are reusable supporting specialists already available in `.github/agents/`.

## Available skills and when to use them

| Skill | Use when | Main outcome |
|---|---|---|
| `requirements-analysis` | The brief is vague or incomplete, before architecture or implementation. | Facts, assumptions, open questions, MVP scope, acceptance criteria |
| `architecture-design` | Requirements are sufficiently framed and a technical design is needed. | Alternatives, trade-offs, boundaries, contracts, ADRs |
| `api-design` | Defining or reviewing REST APIs used by frontend, integrations, or administrators. | Versioned request/response contracts, validation and error semantics |
| `testing-validation` | Planning or executing validation at any milestone. | Risk-based test strategy and reproducible evidence |
| `code-review` | Reviewing generated or human-written changes before acceptance. | Evidence-based findings classified by severity |
| `technical-documentation` | Recording project knowledge, decisions, progress, and process evidence. | Accurate, traceable documentation |
| `ambiguity-to-plan` | Turning an underspecified brief into a bounded execution plan. | Plan, assumption register, milestones, acceptance criteria |
| `vertical-slice-design` | Selecting and designing the smallest end-to-end demonstrable path. | Domain boundaries, contracts, adapters, and test seams |
| `evidence-first-validation` | Verifying claims made by AI-generated plans, designs, or code. | Falsifiable checks and recorded corrections |
| `process-capture` | Throughout the project when prompts, decisions, and course corrections occur. | Complete AI-assisted development record |

Use the narrowest applicable skill. Combine skills when the work crosses phases, but do not use a skill as a substitute for an unresolved product or architecture decision.

## Collaboration model

1. **Frame:** Product Architect and Product Analyst establish facts, users, assumptions, MVP scope, and acceptance criteria.
2. **Design:** Solution Architect applies `architecture-design` and `api-design` to produce boundaries and contracts.
3. **Approve:** Human review is required for major scope, architecture, technology, security, or external-integration decisions.
4. **Build:** Backend Developer and Frontend Developer implement the approved vertical slice against the approved contracts.
5. **Validate:** QA Engineer and Validation Reviewer independently run `testing-validation` and `code-review`; implementers do not self-approve their own work.
6. **Document:** Technical Writer and Feature Lead record prompts, decisions, progress, evidence, rejected approaches, and course corrections.
7. **Correct:** Findings return to the responsible developer; corrections are revalidated and linked to the original evidence.

Agents may work in parallel only when their outputs are independent. Shared contracts and decisions must be reconciled before dependent implementation continues.

## Decisions requiring human approval

Agents must pause and request approval before:

- Changing the approved MVP scope or adding material business behavior.
- Converting an assumption into a confirmed requirement.
- Making a major architecture, technology, persistence, deployment, or integration change.
- Changing an approved API, event, data, or provider contract in a breaking way.
- Introducing significant dependencies, infrastructure, operational cost, or vendor lock-in.
- Changing authentication, authorization, privacy, security, retention, or data-handling behavior materially.
- Accepting a blocker, high-severity defect, security risk, or unverified external integration.
- Overriding another agent's work or resolving a cross-agent conflict without an explicit decision.

Routine implementation choices within approved boundaries may be made by the responsible agent, but significant decisions must still be documented.

## Handoff protocol

Every handoff must include:

- **Context:** What problem or milestone is being addressed.
- **Inputs:** Relevant requirements, contracts, files, decisions, and prior evidence.
- **Completed work:** What was produced and where it lives.
- **Open questions:** Ambiguities, assumptions, and decisions still needed.
- **Risks and limitations:** Known failure modes, unverified claims, and deferred scope.
- **Validation:** Commands or checks run, exact result, and what remains untested.
- **Requested action:** The next agent's bounded objective and expected outputs.

The receiving agent must review the handoff and source artifacts before editing. If the handoff conflicts with approved requirements or contracts, stop and surface the conflict. Do not silently reinterpret it.

## Documentation and evidence rules

- Distinguish AI suggestions, human-approved decisions, and observed evidence.
- Record meaningful prompts in `prompts/`.
- Record decisions in `docs/decisions/`.
- Record plans and assumptions in `docs/planning/`.
- Record architecture and contracts in `docs/architecture/`.
- Record tests, findings, and validation evidence in `docs/validation/`.
- Record milestone status and handoffs in `docs/progress/`.
- Never claim that a test, integration, or review passed without running it and preserving the result.
