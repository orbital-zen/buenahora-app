FROM node:24-bookworm-slim AS astro
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY astro.config.mjs tsconfig.json ./
COPY src ./src
COPY public ./public
COPY services/payload/src ./services/payload/src
# Web module entries and shared definitions retain the repository layout.
COPY modules/registry.ts ./modules/registry.ts
COPY modules/billing-cl/module.ts ./modules/billing-cl/module.ts
COPY modules/reservations ./modules/reservations
COPY modules/patients ./modules/patients
COPY modules/clinical-records ./modules/clinical-records
COPY modules/cash-flow ./modules/cash-flow
ARG PUBLIC_SITE_URL
RUN npm run build
CMD ["npm", "start"]

FROM node:24-bookworm-slim AS payload
RUN apt-get update && apt-get install -y --no-install-recommends php-cli php-xml php-mbstring php-curl php-bcmath openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY services/payload/package.json services/payload/package-lock.json ./
RUN npm ci
COPY services/payload/ ./
# The flattened backend resolves the shared registry and fiscal engine at /modules.
COPY modules/registry.ts /modules/registry.ts
COPY modules/reservations/module.ts /modules/reservations/module.ts
COPY modules/patients/module.ts /modules/patients/module.ts
COPY modules/clinical-records/module.ts /modules/clinical-records/module.ts
COPY modules/cash-flow/module.ts /modules/cash-flow/module.ts
COPY modules/cash-flow/domain.ts /modules/cash-flow/domain.ts
COPY modules/billing-cl /modules/billing-cl
ENV BILLING_ENGINE_PATH=/modules/billing-cl/engine.php
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
RUN PAYLOAD_SECRET=orbital-build-only npm run build
CMD ["node", "serve.mjs"]
