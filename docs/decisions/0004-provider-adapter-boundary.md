# ADR-0004: Isolate notification providers behind a common contract

- **Status:** Proposed — requires human approval
- **Context:** Email and Slack are required, and future channels must be addable without changing alert evaluation.
- **Problem:** Embedding provider-specific behavior in matching or alert logic would make future channels expensive and hard to test.
- **Considered alternatives:** Provider-specific branches in the alert service; a common provider interface with separate adapters.
- **Decision:** Propose a provider interface with separate Email and Slack adapters, normalized results, and persisted delivery attempts.
- **Reasons:** It keeps core matching provider-agnostic and permits deterministic contract tests.
- **Consequences:** Provider registration/configuration must be designed, and adapters must honestly distinguish simulated from live delivery.
