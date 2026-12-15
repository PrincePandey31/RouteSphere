# Phase 5 API

The browser uses `/api/logistics/<allowlisted path>` on Next.js port 3075. The proxy forwards bearer authorization to the fixed Express origin (`ROUTESPHERE_API_URL` or 127.0.0.1:5075). It restricts methods, paths, query keys, and request size; the API remains authoritative for roles and tenant access. The existing `/api/security` routes are reused for login, refresh and logout. No tokens are persisted in local storage.

New `GET /api/v1/tracking/fleet-positions`: admin/dispatcher see up to 100 tenant vehicles; driver sees only actively assigned vehicles; customers and warehouse operators get 403. Response `{items:[{id,registration,status,observed_at,latitude,longitude}]}`. Missing GPS fields are null. A location read audit event is recorded. No new database migration.

See phase-02, phase-03 and phase-04 API notes for existing contracts. Polling is every 10 seconds while applicable, not push streaming. HTTP proxy smoke tests do not replace real browser tests.
