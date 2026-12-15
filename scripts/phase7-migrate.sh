#!/bin/sh
set -eu
cd /app/apps/backend
./../../node_modules/.bin/tsx scripts/phase2-db.ts migrate
./../../node_modules/.bin/tsx scripts/phase2-db.ts seed
./../../node_modules/.bin/tsx scripts/phase3-db.ts
./../../node_modules/.bin/tsx scripts/phase4-db.ts
./../../node_modules/.bin/tsx scripts/phase6-db.ts
