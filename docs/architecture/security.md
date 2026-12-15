# Phase 2 data and security model

Browser (memory-only bearer token) -> allowlisted Next.js proxy -> Express -> PostgreSQL and Redis. Express checks HMAC signature, issuer, audience, expiry, session and active user on each protected request. Database role is authoritative. No external AI provider.

```mermaid
erDiagram
 ORGANIZATIONS ||--o{ USERS : owns
 USERS ||--o{ SESSIONS : authenticates
 SESSIONS ||--o{ REFRESH_HISTORY : rotates
 ORGANIZATIONS ||--o{ WAREHOUSES : owns
 WAREHOUSES ||--o{ WAREHOUSE_MEMBERS : grants
 USERS ||--o{ WAREHOUSE_MEMBERS : belongs
 ORGANIZATIONS ||--o{ VEHICLES : owns
 USERS ||--o{ SHIPMENTS : customer
 WAREHOUSES ||--o{ SHIPMENTS : holds
 SHIPMENTS ||--o{ ASSIGNMENTS : allocated
 VEHICLES ||--o{ ASSIGNMENTS : carries
 USERS ||--o{ ASSIGNMENTS : drives
 VEHICLES ||--o{ GPS_EVENTS : reports
 ORGANIZATIONS ||--o{ AUDIT_EVENTS : records
```

Organization ID is present in every business foreign key. SQL uses parameters, and resource scopes are derived from the authenticated user, never client-provided tenant IDs. Customers see own shipments; warehouse operators see assigned warehouse shipments; drivers see actively assigned shipments; dispatchers and admins see their organization's shipments. Raw GPS is denied to customers/warehouse; drivers see at most the latest position of actively assigned vehicles. Admins/dispatchers can see the most recent 50 events for their tenant vehicles. Session rotation uses a row lock; duplicate refresh revokes session. GPS uniqueness is the foundation for Phase 4 event processing; latest projection is not yet implemented.
