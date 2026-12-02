# apps/api/Dockerfile
FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat ffmpeg vips
RUN corepack enable && corepack prepare pnpm@12.18.0 --activate

FROM base AS builder
WORKDIR /app

# Copy dependency manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages/config/package.json ./packages/config/
COPY packages/db/package.json ./packages/db/
COPY packages/editor/package.json ./packages/editor/
COPY packages/shared/package.json ./packages/shared/
COPY packages/theme/package.json ./packages/theme/
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/ui/package.json ./packages/ui/
COPY packages/sections/package.json ./packages/sections/
COPY packages/renderer/package.json ./packages/renderer/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY apps/api/package.json ./apps/api/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages ./packages
COPY apps/api ./apps/api

# Generate Prisma client and build packages + api
ENV NODE_ENV=production
RUN pnpm --filter @citc/config build
RUN pnpm --filter @citc/db build
RUN pnpm --filter @citc/shared build
RUN pnpm --filter @citc/theme build
RUN pnpm --filter @citc/api build

# Prune devDependencies for production and copy generated .prisma client
RUN pnpm --filter @citc/api --prod deploy /app/pruned && \
    PRISMA_SRC=$(find /app/node_modules/.pnpm -name ".prisma" -type d | head -n 1) && \
    for d in $(find /app/pruned/node_modules/.pnpm -path "*/node_modules/@prisma/client" -type d); do \
      cp -r "$PRISMA_SRC" "$(dirname "$(dirname "$d")")/"; \
    done

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 citc

# Create uploads directory and permissions
RUN mkdir -p /data/uploads && chown -R citc:nodejs /data/uploads

COPY --from=builder --chown=citc:nodejs /app/pruned ./
COPY --from=builder --chown=citc:nodejs /app/apps/api/dist ./dist
COPY --from=builder --chown=citc:nodejs /app/packages/db/prisma ./prisma

USER citc

EXPOSE 4000

CMD ["node", "dist/main.js"]

