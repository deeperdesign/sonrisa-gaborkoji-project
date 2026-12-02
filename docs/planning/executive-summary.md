# Discovery Executive Summary

**Status:** Discovery decisions approved; awaiting explicit authorization to begin implementation.

## 1. Understanding of the product

The product is an alert-management system. Users define structured rules for selected categories of world events, choose email and/or Slack destinations, and receive truthful delivery outcomes. An administrator can inspect operational activity. The brief does not define the meaning of “important,” event sources, identity model, delivery guarantees, or exact admin powers.

## 2. Recommended MVP

Build one demonstrable vertical slice:

1. A user creates multiple structured, category-based alerts.
2. A deterministic normalized event fixture is submitted.
3. Enabled alerts are evaluated with explainable matching.
4. Matching alerts create idempotent delivery records for email and Slack.
5. Separate provider adapters execute with deterministic test doubles unless live integrations are approved and verifiable.
6. Delivery success/failure is persisted.
7. An authorized admin inspects users, alerts, events, matches, and deliveries.

Defer live aggregation, complex scheduling, natural-language rules, enterprise identity, and broad administration.

## 3. Recommended architecture

Use a modular monolith with explicit boundaries for identity, alert management, event intake, rule evaluation, notification orchestration, provider adapters, persistence, and administration. Keep the specific technology stack unselected until alternatives are evaluated against challenge constraints.

## 4. Most important assumptions

- Deterministic normalized event fixtures are acceptable for the first slice.
- Alert conditions are explicit structured fields, not hidden importance heuristics.
- Multiple alerts per user are supported.
- Email and Slack can be demonstrated through provider contracts and test doubles if credentials are unavailable.
- Delivery creation is idempotent and external delivery is not claimed to be exactly once.

## 5. Five most important unresolved questions

1. What exact fields define an important event?
2. Which event source, if any, must be live?
3. What authentication and authorization model is acceptable?
4. What exact administration capabilities are required?
5. What provider credentials and delivery guarantees are available?

## 6. Decisions requiring approval

- Approve or revise the proposed MVP scope.
- Approve the modular-monolith direction.
- Approve the deterministic event-source approach.
- Approve structured alert conditions.
- Approve the bounded user/admin permission model.
- Confirmed: TypeScript + NestJS + React/Vite + SQLite with Docker Compose and Redis.
- Confirmed: JWT authentication with `user` and `admin` roles; exact token lifetime and transport remain implementation details within the approved security boundary.
- Confirmed: deterministic mock event provider behind an `EventSource` interface for the MVP.
- Confirmed: structured alert conditions with AND semantics; no natural-language interpretation or hidden importance score.
- Confirmed: bounded operational administration without provider-secret access or unrestricted destructive actions.
- Confirmed: modular queued notification providers with local deterministic mode by default, optional live integrations, isolated failures, normalized results, retries, and idempotency.
- Confirmed: transient-only retries capped at three attempts, configurable 30-day default retention, and soft deletion preserving operational history.
- Confirmed: bounded operational administration without provider-secret access or unrestricted destructive actions.
- Decide whether live email/Slack integrations are required or simulated providers are acceptable.
- Decide retry, retention, and deletion semantics.

All eight user-gated product and operational decisions are confirmed. The modular-monolith ADR remains a proposed architecture recommendation rather than an independently approved decision. Implementation still requires a separate explicit go-ahead.

## 7. Recommended next steps

1. Review the discovery documents and answer the P0 questions.
2. Approve or revise the proposed ADRs and MVP scope.
3. Compare candidate technology stacks and record the selection rationale.
4. Only then authorize the implementation roadmap to begin with the runnable skeleton milestone.
