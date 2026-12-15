FROM node:22-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN chown node:node /app
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node apps/backend/package.json apps/backend/package.json
COPY --chown=node:node apps/frontend/package.json apps/frontend/package.json
COPY --chown=node:node packages/contracts/package.json packages/contracts/package.json
USER node
RUN npm ci --include=optional --no-audit --no-fund --fetch-retries=5 --fetch-timeout=600000 --maxsockets=3 && npm cache clean --force
COPY --chown=node:node apps apps
COPY --chown=node:node packages packages
RUN mkdir -p /app/.local
COPY --chown=node:node scripts/phase7-migrate.sh /app/migrate.sh
RUN sed -i 's/\r$//' /app/migrate.sh
USER node
RUN npm run build
ENV NODE_ENV=production

