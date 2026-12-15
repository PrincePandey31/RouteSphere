# Tracking, routes and dispatch API

Base `/api/v1/tracking`; existing JWT/session auth required. JSON content type. Admin/dispatcher may access all tenant vehicles; driver can ingest/read latest for active assigned vehicle; customer and warehouse cannot access raw location. HTTP 400 invalid input, 401 unauthenticated, 403 forbidden, 404 absent/outside scope, 409 conflict, 503 processor unavailable. IDs UUIDs. Existing Phase 3 status mutation endpoints are unchanged.

| Method | Path | Body / response |
|---|---|---|
| POST | /vehicles/:id/events | `{eventKey, observedAt, latitude, longitude}`; 201 new, 200 identical retry, 409 changed payload |
| GET | /vehicles/:id/latest | `{position: null or row}` |
| POST | /vehicles/:id/eta | `{destination:{latitude,longitude},speedKmh}`; distanceKm, etaMinutes, observedAt, stale |
| GET | /vehicles/:id/plan-stops | Active shipment IDs, weight and destination |
| POST | /plans | `{vehicleId,depot:{latitude,longitude},speedKmh,stops:[{id,latitude,longitude,earliestMinute,latestMinute,serviceMinutes}]}`; persisted advisory result |
| GET | /plans | Latest 50 tenant plans |
| PUT | /shipments/:id/deadline | `{dueAt: ISO timestamp}`; job ID/state |
| GET | /alerts | Latest 100 active delay alerts |
| GET | /fleet-summary | vehicles, tracked, fresh, maintenance counts |
| GET | /jobs | Latest 100 tenant jobs |
| POST | /jobs/:id/retry | Fleet admin only; failed job recovery |

Relative window minutes are measured from route start; `id` is the shipment ID. All active assignments must be provided. ETA is a straight-line estimate, not road routing. Location times require timezone and GPS timestamps may not be over five minutes in the future. Stale ETA is marked after 15 minutes. Never publish internal FastAPI endpoints publicly. Swagger local ports 8171 and 8172 show internal contracts.
