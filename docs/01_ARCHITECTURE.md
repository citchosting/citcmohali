# 01 — Architecture

## 1. Monorepo layout

```
citcbuild/
├─ AGENTS.md
├─ PROGRESS.md                # created by agent
├─ README.md
├─ docs/                      # these specs
├─ apps/
│  ├─ web/                    # Public website (Next.js, SSR/ISR)  :3000
│  ├─ admin/                  # Admin panel (Next.js)              :3001
│  └─ api/                    # NestJS API :4000  + worker entry (src/worker.ts)
├─ packages/
│  ├─ db/                     # Prisma schema, client, migrations, seed
│  ├─ shared/                 # Zod schemas, types, section registry schemas, constants
│  ├─ config/                 # env loading + Zod validation (shared by all apps)
│  ├─ ui/                     # Shared React primitives (Button, Container, Icon…)
│  ├─ renderer/               # Rich-text JSON → React renderer (used by web + admin preview)
│  ├─ sections/               # Section React components (used by web + admin live preview)
│  ├─ theme/                  # Theme token types, presets, tokens → CSS variables
│  ├─ eslint-config/
│  └─ tsconfig/
├─ uploads/                   # LOCAL media storage (git-ignored, see 04_MEDIA)
├─ docker/
│  ├─ api.Dockerfile
│  ├─ web.Dockerfile
│  ├─ admin.Dockerfile
│  ├─ caddy/Caddyfile
│  └─ backup/backup.sh
├─ docker-compose.yml         # LOCAL: postgres, redis, mailpit
├─ docker-compose.prod.yml    # PRODUCTION: everything
├─ .env.example
├─ turbo.json
├─ pnpm-workspace.yaml
└─ package.json
```

`packages/sections` and `packages/renderer` are shared, so the **admin live preview renders exactly what the public site renders**.

## 2. Runtime diagram

```
Browser ──► Caddy (TLS, all domains)
             ├── citc.in, other-domain.com ...  ──► web:3000  (Next.js)
             │                                       └── server fetch ──► api:4000 (internal network)
             ├── admin.<main-domain>           ──► admin:3001 (Next.js) ── /api/* rewrite ──► api:4000
             └── */uploads/*                   ──► served directly from uploads volume (immutable cache)

api:4000 ──► PostgreSQL:5432
         ──► Redis:6379 ──► worker (BullMQ: media, mail, schedule, sitemap)
         ──► uploads volume (read/write)
```

## 3. Multi-tenant (multi-domain) resolution
1. `apps/web/middleware.ts` reads the `host` header and normalises it (lowercase, no port; `www.` is kept as its own domain entry).
2. The web app calls `GET /public/site-context?host=<host>` with a server-side token. The API looks up `Domain` → `Site` and returns the site context: site id, active theme tokens, settings, menus, header/footer config. The result is cached in Redis (`site:host:<host>`) and Next's data cache (tag `site:<id>`).
3. If the domain is unknown, the web app returns a neutral 404 page. If the domain is set as non-primary with redirect enabled, it 301s to the primary domain.
4. **Local development:** the domains `localhost`, `site1.localhost`, `site2.localhost` are seeded (`*.localhost` resolves to 127.0.0.1 in modern browsers). You can also override with the `DEV_SITE_HOST` env var.

## 4. Data fetching and caching (public site)
- Pages are rendered on the server with Next.js fetch caching and **cache tags**:
  - `site:<siteId>`: everything for a site (used on theme/settings change)
  - `page:<siteId>:<slug>`
  - `collection:<siteId>:<type>` and `item:<siteId>:<type>:<slug>`
- **On-demand revalidation:** whenever content is published or updated, the API (via the worker) calls `POST {WEB_INTERNAL_URL}/api/revalidate` with `REVALIDATE_SECRET` and the list of tags. The change should be visible in under 5 seconds.
- Fallback time-based revalidation is 1 hour.
- Draft preview: the admin opens `/<slug>?preview=<signed-token>`. The web app verifies the token with the API, enables Next draft mode and renders the unpublished revision with no cache.

## 5. API style
- REST with JSON. Base paths `/admin/*` (authenticated) and `/public/*` (site-scoped, read-only, accessed by the web server with `PUBLIC_API_TOKEN`; forms are the exception). Details are in 03_API.
- OpenAPI/Swagger is generated at `/docs` (disabled in production unless `SWAGGER_ENABLED=true`).

## 6. Environments
Identical code everywhere. Differences live only in `.env`:

| Var | Local | Production |
|---|---|---|
| `NODE_ENV` | development | production |
| `DATABASE_URL` | `postgresql://citc:citc@localhost:5432/citc` | `postgresql://citc:<strong>@postgres:5432/citc` |
| `REDIS_URL` | `redis://localhost:6379` | `redis://redis:6379` |
| `UPLOAD_DIR` | `./uploads` (absolute path resolved from repo root) | `/data/uploads` (Docker volume) |
| `PUBLIC_UPLOADS_URL` | `http://localhost:4000/uploads` | `/uploads` (served by Caddy on every domain) |
| `API_INTERNAL_URL` | `http://localhost:4000` | `http://api:4000` |
| `WEB_INTERNAL_URL` | `http://localhost:3000` | `http://web:3000` |
| `SMTP_*` | Mailpit `localhost:1025` | real SMTP |

Locally the API serves `/uploads` itself through `@nestjs/serve-static`, with the same cache headers as production. In production Caddy serves the uploads, and the API's static serving is turned off with `SERVE_UPLOADS=false`.

## 7. Key libraries
- **API:** NestJS, Prisma, Zod (`nestjs-zod`), argon2, jose (JWT), BullMQ, ioredis, sharp, file-type, svgo, isomorphic-dompurify, nodemailer, pino (`nestjs-pino`), @nestjs/throttler, helmet
- **Web:** Next.js, Tailwind v4, `next/font` (fonts loaded dynamically from the theme), framer-motion (respect reduced motion), embla-carousel, lucide-react icons
- **Admin:** Next.js, TanStack Query, react-hook-form + zod, dnd-kit (drag and drop), TipTap, Radix UI, sonner (toasts), recharts (dashboard)
- **Testing:** Vitest, Supertest (API), Playwright (e2e + responsive screenshots), Lighthouse CI
