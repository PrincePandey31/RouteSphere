CREATE TABLE ai_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, actor_id uuid NOT NULL,
 request_id text NOT NULL, provider text NOT NULL CHECK(provider IN ('extractive','groq','fallback','error')),
 prompt_version text NOT NULL, embedding_version text NOT NULL, evidence_count int NOT NULL CHECK(evidence_count BETWEEN 0 AND 5),
 latency_ms int NOT NULL CHECK(latency_ms>=0), total_tokens int NOT NULL CHECK(total_tokens>=0), created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(organization_id,actor_id) REFERENCES users(organization_id,id), UNIQUE(organization_id,id)
);
CREATE INDEX ai_runs_scope ON ai_runs(organization_id,actor_id,created_at DESC);
CREATE TABLE ai_feedback (
 organization_id uuid NOT NULL, run_id uuid NOT NULL, actor_id uuid NOT NULL, helpful boolean NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(organization_id,run_id,actor_id), FOREIGN KEY(organization_id,run_id) REFERENCES ai_runs(organization_id,id), FOREIGN KEY(organization_id,actor_id) REFERENCES users(organization_id,id)
);
CREATE TABLE ai_review_tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, shipment_id uuid NOT NULL, actor_id uuid NOT NULL,
 request_key uuid NOT NULL, state text NOT NULL DEFAULT 'AWAITING_APPROVAL' CHECK(state IN ('AWAITING_APPROVAL','APPROVED','REJECTED','STALE')),
 observed_due_at timestamptz NOT NULL, observed_status text NOT NULL, decided_by uuid, decided_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(organization_id,shipment_id) REFERENCES shipments(organization_id,id), FOREIGN KEY(organization_id,actor_id) REFERENCES users(organization_id,id), FOREIGN KEY(organization_id,decided_by) REFERENCES users(organization_id,id), UNIQUE(organization_id,actor_id,request_key),
 CHECK((state='AWAITING_APPROVAL' AND decided_by IS NULL AND decided_at IS NULL) OR (state<>'AWAITING_APPROVAL' AND decided_by IS NOT NULL AND decided_at IS NOT NULL))
);
CREATE INDEX ai_review_scope ON ai_review_tasks(organization_id,created_at DESC);
