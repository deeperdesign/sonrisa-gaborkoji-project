# ADR-0002: Prefer a modular monolith for the MVP

- **Status:** Confirmed by user direction
- **Context:** The MVP needs event intake, alert evaluation, provider delivery, persistence, and administration within a 24-hour challenge.
- **Problem:** A distributed architecture could add operational complexity without evidence that scale requires it.
- **Considered alternatives:** Modular monolith with explicit interfaces; distributed services with an event bus.
- **Decision:** Use a modular monolith with explicit domain, provider, persistence, and administration boundaries.
- **Reasons:** It is easier to run, test, inspect, and demonstrate while preserving future extraction seams.
- **Consequences:** Independent scaling is limited, so provider jobs run through the approved Redis-backed queue. A service split can be considered later only if evidence justifies it.
