# CITC Sapphire — Build Progress

> Updated after each completed phase. Tick items as they are completed.

---

## Phase 0 — Monorepo and Infrastructure

- [x] pnpm workspace + Turborepo + shared tsconfig/eslint/prettier, Node LTS pinned in `.nvmrc` and `engines`
- [x] `packages/config` with Zod env validation, `.env.example`, `gen:secrets` script
- [x] `docker-compose.yml` (postgres 17, redis 7, mailpit)
- [x] `.gitignore` (node_modules, .env*, uploads/, dist, .next)
- [x] Scaffold apps: `api` (NestJS), `web` (Next.js), `admin` (Next.js), each with a working hello page or route
- [x] `packages/db` with Prisma schema connected to local Docker Postgres
- [x] `README.md` — quick-start commands
- [x] Install dependencies (`pnpm install`)
- [x] Start infrastructure (`pnpm infra:up`)
- [x] Run `GET localhost:4000/health` → ok (DB, Redis, Uploads all ok)
- [x] Verify config fails fast when env var is missing

**Phase 0 Acceptance: VERIFIED & PASSED**

---

## Phase 1 — Database, Seed and Auth

- [ ] Full Prisma schema (02), first migration (`prisma migrate dev`)
- [ ] Idempotent seed: roles, super admin, 6 theme presets, 2 sites with domains, minimal content
- [ ] Auth module (login, refresh rotation, logout, forgot/reset, 2FA), RBAC guard, site-scope guard, audit log interceptor
- [ ] Admin: login screen, app shell, site switcher, protected routes, user menu

**Acceptance:** you can log in to the admin as the seeded super admin. The refresh flow works after the access token expires. An Editor test user cannot reach the users/roles API (403). A tenant isolation test passes.

## Phase 2 — Media System
_Not started_

## Phase 3 — Theme Engine and Global Layout
_Not started_

## Phase 4 — Sections and Page Builder
_Not started_

## Phase 5 — Content Editor and Collections
_Not started_

## Phase 6 — Forms, Leads and Careers
_Not started_

## Phase 7 — SEO and GEO
_Not started_

## Phase 8 — Multi-site Management, Users and System
_Not started_

## Phase 9 — Seed Content Polish and Responsive QA
_Not started_

## Phase 10 — Production Readiness
_Not started_

