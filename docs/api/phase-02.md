# Phase 2 REST API
Base: http://127.0.0.1:5075/api/v1

| Method/path | Auth | Body / behavior |
|---|---|---|
| POST /auth/login | none | organization, email, password; returns user and access/refresh tokens |
| POST /auth/refresh | refresh token | refreshToken; rotates token |
| POST /auth/logout | bearer | empty object; 204, revokes session |
| GET /auth/me | bearer | current user |
| GET /shipments | bearer | limit 1–100, offset 0–10000; scoped records |
| GET /vehicles/:id/location-history | bearer | UUID; restricted GPS reads |
| GET /admin/audit | admin bearer | latest 50 audit entries |

Errors use error.code and requestId; 400 invalid input, 401 unauthorized, 403 role forbidden, 404 missing/out-of-scope resource, 429 auth throttled, 503 Redis unavailable, 500 internal error. Existing health endpoints are public. No refresh token or password should be recorded in logs. The Next.js proxy supports login, refresh, logout, me and shipments only.
