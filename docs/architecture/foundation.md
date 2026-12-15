# Foundation architecture

```mermaid
flowchart TD
  Browser --> Web[Next.js 3075]
  Web --> API[Express 5075]
  API --> DB[(PostgreSQL 55475)]
  API --> Cache[(Redis 56375)]
  API --> Route[FastAPI route 8171]
  API --> Tracking[FastAPI tracking 8172]
  API --> AI[FastAPI AI 8173 - inference disabled]
```

The frontend uses a same-origin route handler; the browser does not need cross-origin configuration. Express owns future business transactions and serves liveness separately from dependency readiness. Python services own bounded computations; Phase 1 contains no domain data. Redis is not the authoritative business store. The database is a local container with a named volume. Phase 2 will introduce migrations and authorization. Phase 6 will introduce vector retrieval (pgvector or documented equivalent) and hosted model provider configuration.

## Decisions

- One npm workspace and one shared Python environment to limit duplication.
- Use `pg` for connectivity now; decide ORM/migrations in Phase 2 without creating competing schemas.
- Development services bind only to loopback. Compose runs dependencies only; full containerization is later.
- Probes run concurrently with finite connection/HTTP timeouts; readiness failure is HTTP 503, while process liveness remains HTTP 200.
- AI model disabled explicitly. No credentials or model downloads; health is not inference verification.
- No external maps, GPS or shipment data; later use synthetic events and sandbox integrations.
