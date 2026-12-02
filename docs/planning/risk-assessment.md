# Risk Assessment

**Status:** Discovery proposal.

| ID | Risk | Probability | Impact | Mitigation | Validation approach |
|---|---|---:|---:|---|---|
| R-01 | “Important” remains undefined and becomes hidden business logic. | High | High | Use explicit structured conditions and label the importance model as a decision. | Review acceptance criteria and matching tests against approved scope. |
| R-02 | External event sources are assumed without contracts or credentials. | High | High | Use deterministic normalized fixtures behind an event-source boundary. | Clean-checkout event submission and replay tests. |
| R-03 | Email/Slack integrations appear configured but are not actually verified. | High | High | Use provider contracts/test doubles and label live integration status. | Adapter contract tests plus explicit credential/integration evidence. |
| R-04 | Duplicate events spam users. | Medium | High | Persist stable event identifiers and unique delivery idempotency keys. | Replay the same event and inspect delivery count. |
| R-05 | Provider failure is reported as success. | Medium | High | Normalize provider results and persist failure attempts. | Forced provider failure test and admin inspection. |
| R-06 | Admin access exposes or changes too much data. | Medium | High | Define bounded admin permissions and server-side authorization. | Role matrix tests and secret-redaction checks. |
| R-07 | Authentication is implemented as a demo shortcut without clear limitations. | Medium | High | Seek approval for identity model and document non-production status. | Unauthorized request tests and documentation review. |
| R-08 | Distributed architecture consumes the challenge budget. | Medium | Medium | Prefer a modular monolith and require evidence before introducing infrastructure. | Local startup, test complexity, and milestone burn-down review. |
| R-09 | API contracts drift between frontend and backend. | Medium | High | Approve one versioned outline and add contract tests before integration. | Request/response contract tests and cross-agent review. |
| R-10 | Alert condition model is too broad to implement and test. | Medium | High | Limit MVP to explicit category plus a small set of fields. | Scope review and acceptance-criteria coverage matrix. |
| R-11 | Provider secrets leak through logs, fixtures, or admin responses. | Low/Medium | High | Centralize secret handling, redact output, and use safe projections. | Static review, log inspection, and negative tests. |
| R-12 | Documentation claims exceed observed evidence. | Medium | High | Technical Writer labels suggestions, decisions, and observations separately. | Documentation audit against commands and test artifacts. |
| R-13 | Time is spent on low-value UI breadth instead of the lifecycle. | Medium | Medium | Prioritize one vertical slice and defer enhancements explicitly. | Roadmap exit criteria and daily scope review. |
| R-14 | Retry behavior creates duplicate external notifications. | Medium | High | Bound retries and retain delivery-attempt state; avoid exactly-once claims. | Failure/retry simulation and idempotency review. |

## Highest-risk decisions

The event source, importance semantics, authentication model, provider verification level, and delivery semantics can cause expensive rework. They require explicit approval before implementation.
