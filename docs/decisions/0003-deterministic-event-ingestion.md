# ADR-0003: Use deterministic event ingestion for the MVP

- **Status:** Confirmed by user direction
- **Context:** The brief names event categories but provides no source provider, schema, credentials, or reliability requirements.
- **Problem:** Building against an assumed live source would create unverified integration risk and consume the challenge budget.
- **Considered alternatives:** Live external API integration; scheduled polling; webhooks; deterministic fixtures/manual ingestion behind an event-source boundary.
- **Decision:** Use a deterministic mock event provider behind an `EventSource` interface, submitting normalized events through a controlled MVP path.
- **Reasons:** It enables reproducible end-to-end tests while preserving a source adapter seam for later integrations.
- **Consequences:** The MVP demonstrates real processing and notification behavior, not live event discovery. This limitation must be visible in the final submission; live providers can be added behind the same boundary later.
