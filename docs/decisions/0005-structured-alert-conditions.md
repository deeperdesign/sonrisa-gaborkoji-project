# ADR-0005: Use explicit structured alert conditions

- **Status:** Confirmed by user direction
- **Context:** The brief says “important” but defines no semantics.
- **Problem:** An opaque importance heuristic or natural-language interpreter would be difficult to explain, validate, and scope.
- **Considered alternatives:** Hidden importance score; natural-language alert interpretation; explicit structured conditions.
- **Decision:** Use structured alert conditions with one event category and explicit criteria combined with AND semantics. Criteria may include case-insensitive keywords, location/region, minimum severity, and category-specific market symbol plus numeric threshold/direction.
- **Reasons:** Structured conditions are explainable, deterministic, and suitable for focused tests.
- **Consequences:** The first UI will be less expressive than a natural-language system, and richer condition types may require later design. The MVP will not use a hidden importance score or natural-language interpretation.
