CREATE TABLE route_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL,
 vehicle_id uuid NOT NULL, actor_id uuid NOT NULL, input jsonb NOT NULL, result jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(organization_id,vehicle_id) REFERENCES vehicles(organization_id,id),
 FOREIGN KEY(organization_id,actor_id) REFERENCES users(organization_id,id)
);
CREATE INDEX route_plans_org_time ON route_plans(organization_id,created_at DESC);
-- Projection is derived from immutable events, not a second authoritative location table.
CREATE VIEW latest_vehicle_positions AS
 SELECT DISTINCT ON (organization_id,vehicle_id) organization_id,vehicle_id,id,event_key,observed_at,latitude,longitude
 FROM gps_events ORDER BY organization_id,vehicle_id,observed_at DESC,id DESC;
ALTER TABLE shipments ADD COLUMN delivery_due_at timestamptz;
CREATE TABLE dispatch_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, shipment_id uuid NOT NULL,
 due_at timestamptz NOT NULL, available_at timestamptz NOT NULL,
 state text NOT NULL DEFAULT 'PENDING' CHECK(state IN ('PENDING','DONE','FAILED')),
 attempts int NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5), last_error text,
 UNIQUE(organization_id,shipment_id,due_at),
 FOREIGN KEY(organization_id,shipment_id) REFERENCES shipments(organization_id,id)
);
CREATE INDEX dispatch_jobs_ready ON dispatch_jobs(available_at,id) WHERE state='PENDING';
CREATE TABLE delay_alerts (
 job_id uuid PRIMARY KEY REFERENCES dispatch_jobs(id), created_at timestamptz NOT NULL DEFAULT now()
);
