# 13 — DevOps: Local (Docker Postgres) + Production, Same Code

## 1. Principles
- Local and production run the **same Postgres 17 and Redis 7 images**, the same migrations and the same code. Only `.env` differs.
- Locally, only the infrastructure runs in Docker (Postgres, Redis, Mailpit). The apps run on the host with `pnpm dev` for fast hot reload. Optionally the whole production stack can also run locally to test it (`pnpm prod:local`).
- Production runs everything in Docker on one VPS, behind **Caddy**, which gives automatic HTTPS for every domain.

## 2. `docker-compose.yml` (LOCAL)
```yaml
name: citc-dev
services:
  postgres:
    image: postgres:17-alpine
    environment: { POSTGRES_USER: citc, POSTGRES_PASSWORD: citc, POSTGRES_DB: citc }
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U citc"], interval: 5s, retries: 10 }
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
    command: ["redis-server", "--appendonly", "yes"]
    volumes: [redisdata:/data]
  mailpit:
    image: axllent/mailpit
    ports: ["1025:1025", "8025:8025"]
volumes: { pgdata: {}, redisdata: {} }
```
Uploads stay in `./uploads` on the host (git-ignored), so files are easy to inspect.

## 3. `docker-compose.prod.yml` (PRODUCTION)
Services:
- `postgres`: not port-exposed, volume `pgdata`, strong password from env, healthcheck.
- `redis`: not exposed, with `requirepass`.
- `migrate`: one-shot service using the api image. It runs `prisma migrate deploy`, then exits. The api and worker `depends_on` it with `condition: service_completed_successfully`.
- `api`: runs `node dist/main.js`, mounts volume `uploads:/data/uploads`, healthcheck `/health`.
- `worker`: same image as api, runs `node dist/worker.js`, mounts the same uploads volume, and has `ffmpeg` installed in the image.
- `web`: Next.js `output: "standalone"`, port 3000 internal.
- `admin`: Next.js standalone, port 3001 internal.
- `caddy`: ports 80/443, mounts the Caddyfile, `caddy_data`, `caddy_config`, and `uploads:/srv/uploads:ro`.
- `backup`: an alpine container with a cron job that runs the nightly `pg_dump -Fc` to `/backups` (keeps 14 daily and 8 weekly dumps) and a tar of the uploads (incremental with rsync to a backup dir). An optional `BACKUP_RSYNC_TARGET` pushes them off-server.

All services use `restart: unless-stopped` and log rotation (`max-size: 10m`, `max-file: 5`).

## 4. Caddyfile (multi-domain, auto TLS)
```caddy
{
  email {$ACME_EMAIL}
  on_demand_tls {
    ask http://api:4000/internal/tls-ask     # returns 200 only if host exists in Domain table
  }
}

{$ADMIN_HOST} {
  encode zstd gzip
  reverse_proxy admin:3001
}

https:// {
  tls { on_demand }
  encode zstd gzip
  @private path /uploads/private/*
  respond @private 404
  handle_path /uploads/* {
    root * /srv/uploads
    header Cache-Control "public, max-age=31536000, immutable"
    header X-Content-Type-Options nosniff
    file_server
  }
  handle /api/public/forms/* /api/public/careers/* /api/public/newsletter/* {
    uri strip_prefix /api
    reverse_proxy api:4000
  }
  handle { reverse_proxy web:3000 }
}
```
Adding a new domain: in the admin, add the domain to a Site, then point the DNS A record to the VPS. Caddy issues the certificate automatically on the first request.

## 5. Dockerfiles
Multi-stage builds with `pnpm fetch` / `turbo prune --docker` so only the needed workspace is included. Final images are `node:<LTS>-alpine` running as a non-root user. The API image includes `vips` support for sharp (prebuilt) and `ffmpeg` (worker). `NEXT_TELEMETRY_DISABLED=1`.

## 6. Environment
`.env.example` documents **every** variable. `packages/config` validates them with Zod at boot. Required:
```
NODE_ENV, APP_URL_ADMIN, DATABASE_URL, REDIS_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET,
APP_ENCRYPTION_KEY (32 bytes base64), PUBLIC_API_TOKEN, REVALIDATE_SECRET, PREVIEW_SECRET,
UPLOAD_DIR, PUBLIC_UPLOADS_URL, SERVE_UPLOADS, MAX_UPLOAD_MB, API_INTERNAL_URL, WEB_INTERNAL_URL,
SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM,
SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, DEV_SITE_HOST (optional), ACME_EMAIL, ADMIN_HOST,
POSTGRES_PASSWORD, REDIS_PASSWORD (prod), SWAGGER_ENABLED, LOG_LEVEL
```
Add a `pnpm gen:secrets` script that prints strong random values for a new `.env`.

## 7. Root scripts (`package.json`)
```
dev            turbo dev (api, worker, web, admin in parallel)
infra:up       docker compose up -d
infra:down     docker compose down
db:migrate     prisma migrate dev
db:deploy      prisma migrate deploy
db:seed        tsx packages/db/prisma/seed.ts
db:reset       prisma migrate reset (local only — refuse if NODE_ENV=production)
db:studio      prisma studio
build, lint, typecheck, test, test:e2e, lhci
media:regenerate, media:verify
prod:local     docker compose -f docker-compose.prod.yml --env-file .env.prodlocal up --build
gen:secrets
```

## 8. Local quick start (must work exactly, put this in the README)
```bash
pnpm install
cp .env.example .env
pnpm infra:up
pnpm db:migrate && pnpm db:seed
pnpm dev
# Web:    http://localhost:3000      (Site: CITC Main)
#         http://site2.localhost:3000 (Site: CITC Demo 2 – different theme)
# Admin:  http://localhost:3001
# API:    http://localhost:4000/docs
# Mail:   http://localhost:8025
```

## 9. Production deploy (VPS)
1. Install Docker and the compose plugin. Clone the repo, then `cp .env.example .env` and fill in production values (`pnpm gen:secrets`).
2. Point the DNS records for `ADMIN_HOST` and each site domain to the server.
3. `docker compose -f docker-compose.prod.yml up -d --build`
4. First run only: `docker compose -f docker-compose.prod.yml run --rm api node dist/seed.js --minimal` (roles, super admin and presets, with no demo content unless `--demo` is passed).
5. Updates: `git pull && docker compose -f docker-compose.prod.yml up -d --build`. Migrations run automatically through the `migrate` service.
6. Optional CI: a GitHub Actions workflow that runs lint, typecheck, tests, builds the images and deploys over SSH.

## 10. Migration safety
- Migrations must be backward-compatible (expand → migrate → contract). Never rename a column in a single step in production.
- Take a backup before `migrate deploy` (the `migrate` service runs `pg_dump` first when `BACKUP_BEFORE_MIGRATE=true`).
