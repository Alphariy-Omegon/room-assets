# syntax=docker/dockerfile:1

FROM node:22-alpine AS base

WORKDIR /app

RUN apk add --no-cache openssl

FROM base AS deps

COPY package.json package-lock.json ./

RUN npm ci

FROM deps AS dev

ENV NODE_ENV=development

COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

RUN npm run db:generate

EXPOSE 3000

CMD ["sh", "-ec", "npm run db:generate && npm run db:deploy && if [ \"${DEMO_SEED:-false}\" = \"true\" ]; then ./node_modules/.bin/tsx src/seed-runner.ts; fi; exec ./node_modules/.bin/tsx watch src/server.ts"]

FROM deps AS build

COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

RUN npm run db:generate

RUN npm run build

RUN set -eu; \
    mkdir -p dist/generated/prisma; \
    found=0; \
    for engine in src/generated/prisma/*.node; do \
      if [ -f "$engine" ]; then \
        cp "$engine" dist/generated/prisma/; \
        found=1; \
      fi; \
    done; \
    test "$found" -eq 1

RUN npm prune --omit=dev

FROM base AS prod

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/dist ./dist

USER node

EXPOSE 3000

CMD ["sh", "-ec", "npm run db:deploy && if [ \"${DEMO_SEED:-false}\" = \"true\" ]; then node dist/seed-runner.js; fi; exec node dist/server.js"]
