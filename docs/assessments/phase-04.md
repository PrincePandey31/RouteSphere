# Phase 4 assessment evidence

Partial implementation of assessments 05 (optimization), 06 (tracking), 07 (dispatch), 12 (testing), and the late/duplicate GPS capstone. AI extensions, complete frontend, external integrations, production deployment and incident exercises remain future phases.

1. Apply migration 004 using setup-phase4.ps1.
2. Run test-phase4.ps1 and capture actual tests/build output.
3. Launch start-phase1.ps1 and in a separate terminal start-worker-phase4.ps1.
4. Verify API /health before verify-phase4.ps1; if connection refused, start backend manually with npm.cmd run dev:api and inspect its output.
5. Run node scripts/simulate-gps-phase4.mjs for 12 synthetic events on a new synthetic vehicle.
6. Capture the live verification output and relevant screenshots without credentials. Review all current limitations in architecture/tracking-dispatch.md. No claimed live pass until executed on your laptop.

Correctness benchmark: the Python distance test compares 1 degree longitude at the equator against ~111.195 km; the route fixture checks exact load capacity, window waiting and service time. Live verification checks 3 distinct events in history and no rollback to a late event, exact retry vs conflicting key, access restrictions, ETA, route persistence and delay alerts. Only synthetic records are created for tests, with route planning reading existing demo assignment data.
