# ADR-0008: Use queued modular providers with local mode by default

- **Status:** Confirmed by user direction
- **Context:** The MVP must be working and extensible, while live provider credentials may not be available.
- **Problem:** Direct provider calls couple alert processing to external availability and make one provider failure affect others.
- **Considered alternatives:** Direct synchronous provider calls; simulated providers only; common provider adapters dispatched through a background queue with optional live transports.
- **Decision:** Define a common `NotificationProvider` interface, implement separate Email and Slack providers, dispatch each delivery independently through the Redis-backed background queue, default to local deterministic mode, and enable live transports through environment configuration.
- **Reasons:** This provides a runnable demo, isolates provider failures, supports retries and idempotency, and preserves future provider extensibility.
- **Consequences:** Queue state and durable delivery state must be kept distinct; startup configuration validation and provider contract tests are required. Live delivery must not be claimed without a real credentialed integration test.
