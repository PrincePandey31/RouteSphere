# Phase 3 — Operations assessment evidence

Partial coverage of handbook assessments 02 (backend APIs), 03 (database), 04 (role security) and 07 (dispatch). Route plan and tracking ingestion, worker retries, AI extensions, full UI and production integration are deferred to later phases.

1. Stop the five app terminals, leave Docker infrastructure running. Install upgrade, then run `scripts/setup-phase3.ps1`.
2. Run `scripts/test-phase3.ps1` to execute all earlier unit tests, 10 new rule tests, TypeScript checks and production builds. Existing SWC issues must be resolved, not skipped.
3. Start with `scripts/start-phase1.ps1`. Run `scripts/verify-phase3.ps1` against your synthetic local demo database only. This creates uniquely named TEST- and CANCEL- shipments, a test vehicle and a closed maintenance record. It checks authentication, roles, cross-tenant isolation, input validation, duplicate tracking, assignment capacity, concurrent assignment, receipt/loading, delivery proof, cancellation and maintenance. Original Phase 2 demo shipment is not mutated. New test records remain in the database; if execution fails midway, inspect the retained data before retrying. Run once per intended evidence capture rather than repeatedly on shared data.
4. Capture output in `docs/evidence/local/` (ignored), review before committing sanitized evidence. Never commit `.env` or `.local`.

Suggested evidence: screenshot of migration history, live verification transcript, unit/build report, role-specific API examples with tokens removed. Do not claim a pass until verified on the target environment.
