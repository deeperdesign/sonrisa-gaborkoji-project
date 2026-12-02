# ADR-0003: Use deterministic event ingestion for the MVP

- **Status:** Proposed — requires human approval
- **Context:** The brief names event categories but provides no source provider, schema, credentials, or reliability requirements.
- **Problem:** Building against an assumed live source would create unverified integration risk and consume the challenge budget.
- **Considered alternatives:** Live external API integration; scheduled polling; webhooks; deterministic fixtures/manual ingestion behind an event-source boundary.
- **Decision:** Propose deterministic normalized event fixtures or a controlled ingestion endpoint for the MVP.
- **Reasons:** It enables reproducible end-to-end tests while preserving a source adapter seam for later integrations.
- **Consequences:** The MVP demonstrates processing and notification behavior, not live event discovery. This limitation must be visible in the final submission.
