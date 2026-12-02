# ADR-0007: Use TypeScript, NestJS, React/Vite, SQLite, Docker Compose, and Redis

- **Status:** Confirmed by user direction for the MVP
- **Context:** The challenge requires a working implementation within 24 hours, with modular provider boundaries and a reproducible local environment.
- **Problem:** The project needs a stack that supports structured backend modules, a usable frontend, persistence, and repeatable setup without unnecessary infrastructure.
- **Considered alternatives:** FastAPI with React; ASP.NET Core with React; TypeScript with NestJS and React/Vite; SQLite alone versus PostgreSQL; containerized versus host-only setup.
- **Decision:** Use TypeScript with NestJS for the backend, React/Vite for the frontend, SQLite as the durable MVP database, and Docker Compose with Redis as an explicit supporting service.
- **Reasons:** One language reduces coordination overhead; NestJS supports modular dependency-injection-friendly design; React/Vite supports a focused UI; SQLite is fast to run locally; Docker Compose makes setup reproducible; Redis is available for bounded ephemeral coordination such as sessions or jobs.
- **Consequences:** The project gains reproducible local infrastructure but must avoid unnecessary Redis coupling. Redis is not the durable source of truth; JWT authentication does not require Redis-backed sessions. SQLite is not a production-scale database decision, and migration or deployment beyond the challenge remains open.
