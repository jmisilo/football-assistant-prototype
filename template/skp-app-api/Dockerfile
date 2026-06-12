# syntax=docker/dockerfile:1

FROM node:22-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable && corepack prepare pnpm@11.4.0 --activate
WORKDIR /app

FROM base AS builder

COPY . .

RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=api
RUN pnpm --filter=api deploy --prod --legacy /prod/api

FROM node:22-slim AS runner

ENV NODE_ENV="production"
ENV PORT="3000"

WORKDIR /app

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs hono

COPY --from=builder --chown=hono:nodejs /prod/api ./

USER hono

EXPOSE 3000

CMD ["node", "dist/index.js"]
