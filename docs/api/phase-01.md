# Foundation HTTP contract

| Endpoint | Result |
| --- | --- |
| GET /health (Express) | 200, `{ "status": "ok", "service": "api" }` |
| GET /ready (Express) | 200 when dependencies are reachable; 503 when degraded |
| GET /api/v1/platform (Express) | Same platform status as readiness |
| GET /health, /ready (each FastAPI service) | 200, service name, phase, disabled capability flag |
| GET /openapi.json (each FastAPI service) | Generated OpenAPI document |
| GET /api/platform/health (Next.js) | Proxies platform status; 502 on backend failure |

Express readiness sample (illustrative, not captured evidence):

```json
{"name":"RouteSphere","phase":1,"aiEnabled":false,"status":"ready","checks":{"postgres":"up","redis":"up","route":"up","tracking":"up","ai":"up"}}
```

Express sends `X-Request-Id`, no-store cache headers, and a safe error envelope for invalid JSON, missing endpoints and unexpected errors. No domain API or user data is available yet. Authentication and full OpenAPI/Postman artifacts are scheduled for later phases.
