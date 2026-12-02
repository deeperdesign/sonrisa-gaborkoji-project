# ADR-0004: Isolate notification providers behind a common contract

- **Status:** Confirmed by user direction
- **Context:** Email and Slack are required, and future channels must be addable without changing alert evaluation.
- **Problem:** Embedding provider-specific behavior in matching or alert logic would make future channels expensive and hard to test.
- **Considered alternatives:** Provider-specific branches in the alert service; a common provider interface with separate adapters.
- **Decision:** Use a common `NotificationProvider` interface with separate `EmailProvider` and `SlackProvider` implementations, normalized results, persisted attempts, and Redis-backed background jobs.
- **Reasons:** It keeps core matching provider-agnostic and permits deterministic contract tests.
- **Consequences:** Provider registration/configuration must be designed, adapters must distinguish local deterministic from live delivery, and provider jobs must fail independently. Live integrations remain optional and require real credentialed verification before being claimed as working.
- **Scope constraint:** The implementation must provide a working end-to-end path while keeping provider-specific transport behind modular object-oriented interfaces. SOLID principles should be applied where they reduce coupling, not as a reason to over-engineer the MVP.
