# Phase 3 REST contracts

Base: `http://127.0.0.1:5075/api/v1/ops`. Use Phase 2 bearer access token. JSON bodies must match the documented fields; unknown fields rejected. UUIDs refer to the same organization. Error shape `{ "error": { "code": "...", "requestId": "..." } }`. 400 invalid input, 401 unauthorized, 403 forbidden, 404 missing/out-of-scope, 409 conflict, 503 temporary database lock/statement timeout. List routes accept `limit` 1–100 and `offset` 0–10000. Existing `GET /api/v1/shipments` remains the scoped list.

| Method and path | Roles | Body / details |
|---|---|---|
| GET /shipments/:id | Scoped roles | Shipment detail |
| GET /catalog/:kind | Admin, dispatcher | vehicles, drivers, warehouses, customers |
| POST /shipments | Admin, dispatcher | trackingNumber, customerId, warehouseId, weightKg, origin, destination; 201 |
| PATCH /shipments/:id | Admin, dispatcher | origin, destination, weightKg; before receipt and assignment |
| POST /shipments/:id/assign | Admin, dispatcher | driverId, vehicleId; 201 |
| POST /shipments/:id/warehouse | Admin, member warehouse operator | event RECEIVED or LOADED |
| POST /shipments/:id/status | Admin, dispatcher; assigned driver for transit | status IN_TRANSIT or CANCELLED |
| POST /shipments/:id/proof | Admin, assigned driver | recipient, note, fileName (synthetic .txt), contentBase64; 201 |
| GET /shipments/:id/proof | Scoped roles | Metadata and base64 proof |
| POST /vehicles | Admin | registration, capacityKg; 201 |
| PATCH /vehicles/:id | Admin | registration, capacityKg; AVAILABLE only |
| POST /warehouses | Admin | name; 201 |
| PUT /warehouses/:id/members | Admin | userId of warehouse operator; 204 |
| PUT /drivers/:id/profile | Admin | licenseReference, licenseExpires YYYY-MM-DD |
| GET /maintenance | Admin, dispatcher | Paginated records |
| POST /vehicles/:id/maintenance | Admin | description; 201 |
| POST /maintenance/:id/close | Admin | resolution |

Weight and capacity: positive, <=100000 kg, max 3 decimal places. Most text fields are 1–200 characters. Note <=500. Proof file name <=100 characters; use alphanumeric, underscore or hyphen stem and .txt extension. Validated proof bytes are 1–16384, no NUL byte. API does not interpret uploaded contents. Only synthetic text proof is supported in Phase 3.

Example create body (replace UUID placeholders with catalog values):
```json
{"trackingNumber":"RS-DEMO-002","customerId":"CUSTOMER_UUID","warehouseId":"WAREHOUSE_UUID","weightKg":15,"origin":"Synthetic depot","destination":"Synthetic destination"}
```
