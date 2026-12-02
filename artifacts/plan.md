# Feature Design & Build Plan

## Objective

Transform the vague alerting brief into a small, working, demonstrable alert-management application while making assumptions, decisions, rejected AI output, and validation evidence visible.

## Current phase: validation and hardening

The discovery, architecture, implementation, and independent QA milestones are complete.
Current work has reconciled evidence and hardened the local/demo MVP. Live provider
integration and external polling remain explicitly unverified or deferred; the approved
administration scope is implemented.

## Milestones

### 1. Frame the problem

**Outcome:** A shared definition of users, journeys, vocabulary, assumptions, and success criteria.

**Exit criteria:**

- Primary user and administrator journeys are documented.
- Must/Should/Could/Won't scope is explicit.
- Unknowns are converted into assumptions or deferred questions.
- Acceptance criteria include normal, invalid, unauthorized, duplicate, and failed-delivery behavior.

### 2. Design the smallest vertical slice

**Outcome:** A technology-appropriate design for one end-to-end path.

**Exit criteria:**

- Event, alert rule, delivery, and administration boundaries are defined.
- Contracts and lifecycle states are documented.
- Email and Slack use the same channel abstraction.
- External dependencies have deterministic test doubles or an explicitly runnable configuration.

### 3. Build the slice

**Outcome:** A clean-checkout-runnable implementation covering the agreed Must scope.

**Exit criteria:**

- The primary journey works end to end.
- Focused automated tests cover acceptance criteria and failure modes.
- Setup, configuration, and known limitations are documented.

### 4. Independently validate and correct

**Outcome:** Evidence that the implementation matches the brief and a record of course corrections.

**Exit criteria:**

- A reviewer can reproduce the smoke path from a clean checkout.
- Validation findings are classified and resolved or explicitly accepted.
- Claims about integrations are backed by observed evidence.
- The final scope and residual risks are documented.

### 5. Dynamic topic/source milestone

**Outcome:** Administrators manage database-backed topics and safely configure or demonstrate event sources without coupling external APIs to alert matching.

**Exit criteria:**

- Topic CRUD, ownership/role checks, reference behavior, and validation are approved and tested.
- User and admin dropdowns read active topics from the database.
- Demo submission works only for topics without an API URL and produces normal matching/delivery behavior.
- External source configuration is secret-safe and has explicit failure behavior.
- The selected polling scope, normalized provider contract, and interval policy are documented.
- No live provider capability is claimed without an executable integration test.

### Milestone status

- Framing and architecture: complete.
- MVP implementation: complete.
- Independent validation and QA correction: complete.
- Reliability/security hardening: complete for the approved demo scope.
- Admin inspection, alert lifecycle editing, enable/disable, multiple channels, and structured criteria: implemented and validated.
- Retention/retry policy refinement and an explicit EventSource adapter boundary: deferred; normalized-event ingestion remains the MVP boundary.

## Proposed first vertical slice

One authenticated user creates or edits a rule for a normalized event category and structured matching fields, selects one or more email/Slack channels, submits a deterministic event fixture, and observes one delivery record per matching channel. An administrator can inspect users, alert definitions, event processing, and delivery outcomes.

This is a proposal, not an implementation decision. It keeps the core loop demonstrable while leaving provider choice, richer event sources, and advanced scheduling out of the first slice.

## Deliverables

- Product framing and acceptance criteria.
- Assumption and decision logs.
- Architecture and domain model.
- Working application and focused tests.
- Validation matrix and independent review.
- Prompt history and milestone evidence.
