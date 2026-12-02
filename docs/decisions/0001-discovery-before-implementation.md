# ADR-0001: Complete discovery before implementation

- **Status:** Confirmed by project instruction
- **Context:** The challenge evaluates problem decomposition, decisions, critical evaluation, and evidence, and explicitly requires planning before building.
- **Problem:** Starting code before defining scope and contracts would hide assumptions and increase rework.
- **Considered alternatives:** Start with a broad prototype; implement the notification path first; complete discovery and define a bounded vertical slice.
- **Decision:** Complete and review the discovery artifacts before application implementation.
- **Reasons:** It preserves traceability, makes the MVP testable, and aligns work with the evaluation criteria.
- **Consequences:** No application code is started in this phase; implementation depends on human approval of the remaining material decisions.
