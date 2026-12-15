ALTER TABLE shipments ADD COLUMN origin text NOT NULL DEFAULT 'Synthetic depot', ADD COLUMN destination text NOT NULL DEFAULT 'Synthetic destination', ADD COLUMN warehouse_state text NOT NULL DEFAULT 'PENDING' CHECK (warehouse_state IN ('PENDING','RECEIVED','LOADED'));
ALTER TABLE assignments ADD COLUMN assigned_at timestamptz NOT NULL DEFAULT now(), ADD COLUMN ended_at timestamptz;
-- Phase 2 demo vehicles had active assignments but were left AVAILABLE.
UPDATE vehicles v SET status='ASSIGNED' WHERE status='AVAILABLE' AND EXISTS(SELECT 1 FROM assignments a WHERE a.organization_id=v.organization_id AND a.vehicle_id=v.id AND a.active);
CREATE INDEX assignments_active_vehicle ON assignments(organization_id,vehicle_id) WHERE active;
CREATE TABLE driver_profiles (
 organization_id uuid NOT NULL, driver_id uuid NOT NULL, license_reference text NOT NULL, license_expires date NOT NULL,
 PRIMARY KEY(organization_id,driver_id), FOREIGN KEY(organization_id,driver_id) REFERENCES users(organization_id,id)
);
CREATE TABLE warehouse_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, shipment_id uuid NOT NULL, actor_id uuid NOT NULL,
 event text NOT NULL CHECK(event IN ('RECEIVED','LOADED')), created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(organization_id,shipment_id,event), FOREIGN KEY(organization_id,shipment_id) REFERENCES shipments(organization_id,id), FOREIGN KEY(organization_id,actor_id) REFERENCES users(organization_id,id)
);
CREATE TABLE delivery_proofs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, shipment_id uuid NOT NULL, actor_id uuid NOT NULL,
 recipient text NOT NULL, note text NOT NULL, file_name text NOT NULL, file_bytes bytea NOT NULL CHECK(octet_length(file_bytes) BETWEEN 1 AND 16384), created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(organization_id,shipment_id), FOREIGN KEY(organization_id,shipment_id) REFERENCES shipments(organization_id,id), FOREIGN KEY(organization_id,actor_id) REFERENCES users(organization_id,id)
);
CREATE TABLE maintenance_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, vehicle_id uuid NOT NULL, opened_by uuid NOT NULL,
 description text NOT NULL, opened_at timestamptz NOT NULL DEFAULT now(), closed_at timestamptz, resolution text,
 FOREIGN KEY(organization_id,vehicle_id) REFERENCES vehicles(organization_id,id), FOREIGN KEY(organization_id,opened_by) REFERENCES users(organization_id,id)
);
CREATE UNIQUE INDEX maintenance_open_vehicle ON maintenance_records(organization_id,vehicle_id) WHERE closed_at IS NULL;
