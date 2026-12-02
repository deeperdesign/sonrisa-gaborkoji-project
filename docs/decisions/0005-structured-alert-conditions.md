# ADR-0005: Use explicit structured alert conditions

- **Status:** Proposed — requires human approval
- **Context:** The brief says “important” but defines no semantics.
- **Problem:** An opaque importance heuristic or natural-language interpreter would be difficult to explain, validate, and scope.
- **Considered alternatives:** Hidden importance score; natural-language alert interpretation; explicit structured conditions.
- **Decision:** Propose conditions based on normalized event fields, beginning with category and optional keywords, geography, severity, or numeric threshold.
- **Reasons:** Structured conditions are explainable, deterministic, and suitable for focused tests.
- **Consequences:** The first UI will be less expressive than a natural-language system, and richer condition types may require later design.
