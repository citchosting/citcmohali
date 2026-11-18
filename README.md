# CITC Sapphire

> Website + Headless CMS platform for **CITC – The Hub of IT Pvt. Ltd.**
>
> Built with Next.js, NestJS, PostgreSQL, Redis, Tailwind CSS v4, TipTap, and Docker.

---

## Quick Start (Local Development)

### Prerequisites

- Node.js v24+ (`nvm use` or install from [nodejs.org](https://nodejs.org))
- pnpm v12+ (`npm install -g pnpm`)
- Docker Desktop (for PostgreSQL, Redis, Mailpit)
- Git

### 1. Clone and install

```bash
git clone <repo-url> citcbuild
cd citcbuild
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
pnpm gen:secrets   # Generates secure random values — paste them into .env
# Edit .env and fill in any remaining values (SMTP, etc.)
```

### 3. Start infrastructure (Docker)

```bash
pnpm infra:up
# Starts PostgreSQL 17, Redis 7, and Mailpit
```

### 4. Run database migrations and seed

```bash
pnpm db:migrate    # Creates tables
pnpm db:seed       # Seeds roles, super admin, theme presets, demo content
```

### 5. Start all apps

```bash
pnpm dev
```

| Service | URL |
|---|---|
| Public website (CITC Main) | http://localhost:3000 |
| Public website (Demo 2) | http://site2.localhost:3000 |
| Admin panel | http://localhost:3001 |
| API + Swagger | http://localhost:4000/docs |
| Mail (Mailpit) | http://localhost:8025 |
| Prisma Studio | `pnpm db:studio` |

### Default admin login

| Field | Value |
|---|---|
| Email | `admin@citc.in` (from `SEED_ADMIN_EMAIL` in `.env`) |
| Password | `CitcAdmin@2026!` (from `SEED_ADMIN_PASSWORD` in `.env`) |

> ⚠️ **Change the password immediately** after first login.

---

## Production Deploy (Linux VPS)

### Prerequisites

- Linux VPS with Docker and the compose plugin installed
- Domain names pointed at the VPS (A records)

### 1. Clone and configure

```bash
git clone <repo-url> /opt/citc-sapphire
cd /opt/citc-sapphire
cp .env.example .env
# Fill in all production values, especially:
#   DATABASE_URL, REDIS_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET,
#   APP_ENCRYPTION_KEY, ADMIN_HOST, ACME_EMAIL, POSTGRES_PASSWORD, REDIS_PASSWORD
pnpm gen:secrets  # (run on a machine with Node installed, then copy values)
```

### 2. Build and start

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

This starts: PostgreSQL, Redis, NestJS API, BullMQ worker, Next.js web, Next.js admin, Caddy (auto-TLS), nightly backup.

### 3. First-time seed (production)

```bash
docker compose -f docker-compose.prod.yml run --rm api node dist/seed.js --minimal
# --minimal seeds only roles, super admin, and global theme presets (no demo content)
# Add --demo to also seed demo content
```

### 4. Verify

- Visit `https://ADMIN_HOST` → login screen
- Visit `https://your-domain.com` → public site

### 5. Updates

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
# Migrations run automatically via the 'migrate' service (which runs before api/worker start)
```

---

## Deploying for Another Domain

CITC Sapphire follows a **single-website deployment model**: each deployment serves one website with a dedicated database and admin panel.

To deploy CITC Sapphire for a new domain / website:

1. **Clone the repository** on your target server:
   ```bash
   git clone <repo-url> /var/www/my-new-site
   cd /var/www/my-new-site
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   pnpm gen:secrets
   ```
   Set your domain details in `.env`:
   ```env
   SITE_URL=https://myclient.com
   SITE_DOMAIN=myclient.com
   ADMIN_HOST=admin.myclient.com
   APP_URL_ADMIN=https://admin.myclient.com
   ACME_EMAIL=admin@myclient.com
   ```

3. **Deploy database and start production stack**:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   docker compose -f docker-compose.prod.yml run --rm api node dist/seed.js --minimal
   ```

4. **Point DNS**:
   - Point `myclient.com` and `www.myclient.com` A records to your server IP.
   - Point `admin.myclient.com` A record to your server IP.
   - Caddy automatically provisions Let's Encrypt TLS certificates.
   - Log in at `https://admin.myclient.com` and start customizing pages, themes, and content!

---

## Useful Commands

```bash
# Development
pnpm dev              # Start all apps in watch mode
pnpm infra:up         # Start Docker infra (postgres, redis, mailpit)
pnpm infra:down       # Stop Docker infra
pnpm db:migrate       # Run pending migrations (dev)
pnpm db:seed          # Seed / re-seed the database
pnpm db:studio        # Open Prisma Studio in the browser
pnpm db:reset         # Reset DB (local only — refused in production)
pnpm gen:secrets      # Generate new secrets to paste in .env

# Quality
pnpm lint             # ESLint across all packages
pnpm typecheck        # TypeScript check across all packages
pnpm test             # Run Vitest unit tests
pnpm test:e2e         # Run Playwright end-to-end tests
pnpm lhci             # Run Lighthouse CI

# Media
pnpm media:regenerate --site=citc-main  # Rebuild all image variants
pnpm media:verify                       # Report orphaned files or missing rows

# Production (local)
pnpm prod:local       # Run the full production stack locally
```

---

## Backups and Restore

Nightly backups run automatically in production (the `backup` service in `docker-compose.prod.yml`):

- **14 daily** PostgreSQL dumps (`pg_dump -Fc`) in `/backups/db/daily/`
- **8 weekly** dumps in `/backups/db/weekly/`
- Incremental uploads backup (rsync) in `/backups/uploads/`

### Restore a backup

```bash
# 1. Stop the app
docker compose -f docker-compose.prod.yml stop api worker web admin

# 2. Restore the DB dump
docker compose -f docker-compose.prod.yml exec postgres \
  pg_restore -U citc -d citc -c /backups/db/daily/citc-YYYY-MM-DD.pgdump

# 3. Restart
docker compose -f docker-compose.prod.yml start api worker web admin
```

---

## Architecture Overview

```
Browser → Caddy (TLS, all domains)
  ├── citc.in, other-domain.com → web:3000 (Next.js, SSR)
  │                                └── server fetch → api:4000
  ├── admin.citc.in              → admin:3001 (Next.js)
  └── /uploads/*                 → volume (served by Caddy directly)

api:4000 → PostgreSQL:5432
         → Redis:6379 → BullMQ worker (media, mail, schedule, sitemap)
         → uploads volume (read/write)
```

See `docs/01_ARCHITECTURE.md` for the full diagram.

---

## Known Limitations (v1)

- No multilingual UI (data model is i18n-ready; content can be translated via the `locale` field)
- No client portal, payments, or CRM sync (planned for v2)
- Video optimisation requires `ffmpeg` installed in the Docker image (the worker image includes it)

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `pnpm infra:up` fails | Ensure Docker Desktop is running |
| `GET /health` shows `db: error` | Wait for Postgres healthcheck to pass (`docker compose ps`) |
| `Missing env var` on startup | Run `pnpm gen:secrets` and update `.env` |
| Uploads not served | Ensure `UPLOAD_DIR` exists and is writable |
| Email not arriving | Check Mailpit at http://localhost:8025 |

