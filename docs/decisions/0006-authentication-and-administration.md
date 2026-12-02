# ADR-0006: Keep authorization explicit and administration bounded

- **Status:** Confirmed by user direction
- **Context:** The brief requires users and an admin view but defines neither identity nor admin powers.
- **Problem:** Treating administrators as unrestricted or relying only on frontend checks would create security and scope risk.
- **Considered alternatives:** No authentication; unrestricted admin; explicit user/admin roles with ownership checks and bounded admin actions.
- **Decision:** Use local credential verification with short-lived signed JWT authentication, `user` and `admin` roles, server-side role/ownership checks, and bounded operational admin visibility with safe management actions.
- **Reasons:** It protects user data while keeping the MVP demonstrable.
- **Consequences:** JWT signing and credential configuration must be protected; token revocation/refresh behavior remains a bounded design decision. Admins can inspect operational records and enable/disable alerts, but cannot read provider secrets, impersonate users, or perform unrestricted destructive operations.
