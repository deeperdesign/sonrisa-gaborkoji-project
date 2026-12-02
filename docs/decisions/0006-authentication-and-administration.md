# ADR-0006: Keep authorization explicit and administration bounded

- **Status:** Proposed — requires human approval
- **Context:** The brief requires users and an admin view but defines neither identity nor admin powers.
- **Problem:** Treating administrators as unrestricted or relying only on frontend checks would create security and scope risk.
- **Considered alternatives:** No authentication; unrestricted admin; explicit user/admin roles with ownership checks and bounded admin actions.
- **Decision:** Propose explicit authentication, server-side role/ownership checks, and operational admin visibility with limited management actions.
- **Reasons:** It protects user data while keeping the MVP demonstrable.
- **Consequences:** The identity mechanism and exact admin actions remain approval gates; secrets must remain inaccessible even to ordinary admin projections.
