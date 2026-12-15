CREATE TABLE organizations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,50}$'), name text NOT NULL
);
CREATE TABLE users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), email text NOT NULL CHECK(email=lower(email)), display_name text NOT NULL,
 role text NOT NULL CHECK(role IN ('FLEET_ADMIN','DISPATCHER','DRIVER','WAREHOUSE_OPERATOR','CUSTOMER')), password_hash text NOT NULL, active boolean NOT NULL DEFAULT true,
 UNIQUE(organization_id,email), UNIQUE(organization_id,id)
);
CREATE TABLE sessions (
 id uuid PRIMARY KEY, organization_id uuid NOT NULL, user_id uuid NOT NULL, refresh_hash text NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL, revoked_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(organization_id,user_id) REFERENCES users(organization_id,id)
);
CREATE TABLE refresh_history ( token_hash text PRIMARY KEY, session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, rotated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX sessions_user_idx ON sessions(organization_id,user_id);
CREATE TABLE warehouses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), name text NOT NULL, UNIQUE(organization_id,id));
CREATE TABLE warehouse_members (organization_id uuid NOT NULL, warehouse_id uuid NOT NULL, user_id uuid NOT NULL, PRIMARY KEY(organization_id,warehouse_id,user_id), FOREIGN KEY(organization_id,warehouse_id) REFERENCES warehouses(organization_id,id), FOREIGN KEY(organization_id,user_id) REFERENCES users(organization_id,id));
CREATE TABLE vehicles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), registration text NOT NULL, capacity_kg numeric NOT NULL CHECK(capacity_kg>0), status text NOT NULL DEFAULT 'AVAILABLE' CHECK(status IN ('AVAILABLE','ASSIGNED','MAINTENANCE')), UNIQUE(organization_id,registration), UNIQUE(organization_id,id));
CREATE TABLE shipments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), tracking_number text NOT NULL, customer_id uuid NOT NULL, warehouse_id uuid NOT NULL, status text NOT NULL DEFAULT 'CREATED' CHECK(status IN ('CREATED','ASSIGNED','IN_TRANSIT','DELIVERED','CANCELLED')), weight_kg numeric NOT NULL CHECK(weight_kg>0), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,tracking_number), UNIQUE(organization_id,id), FOREIGN KEY(organization_id,customer_id) REFERENCES users(organization_id,id), FOREIGN KEY(organization_id,warehouse_id) REFERENCES warehouses(organization_id,id));
CREATE TABLE assignments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, shipment_id uuid NOT NULL, driver_id uuid NOT NULL, vehicle_id uuid NOT NULL, active boolean NOT NULL DEFAULT true, UNIQUE(organization_id,id), FOREIGN KEY(organization_id,shipment_id) REFERENCES shipments(organization_id,id), FOREIGN KEY(organization_id,driver_id) REFERENCES users(organization_id,id), FOREIGN KEY(organization_id,vehicle_id) REFERENCES vehicles(organization_id,id));
CREATE UNIQUE INDEX assignment_active_shipment ON assignments(organization_id,shipment_id) WHERE active;
CREATE INDEX assignment_driver ON assignments(organization_id,driver_id) WHERE active;
CREATE INDEX shipments_customer ON shipments(organization_id,customer_id);
CREATE TABLE gps_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, vehicle_id uuid NOT NULL, event_key text NOT NULL, observed_at timestamptz NOT NULL, received_at timestamptz NOT NULL DEFAULT now(), latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90), longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180), UNIQUE(organization_id,vehicle_id,event_key), FOREIGN KEY(organization_id,vehicle_id) REFERENCES vehicles(organization_id,id));
CREATE INDEX gps_latest_idx ON gps_events(organization_id,vehicle_id,observed_at DESC,id DESC);
CREATE TABLE audit_events (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, organization_id uuid NOT NULL REFERENCES organizations(id), actor_id uuid, action text NOT NULL, request_id text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), FOREIGN KEY(organization_id,actor_id) REFERENCES users(organization_id,id));
CREATE INDEX audit_org_time ON audit_events(organization_id,created_at DESC);
