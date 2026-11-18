# AGENTS.md — Master Instructions for the AI Coding Agent

> Project: **CITC Sapphire** — Website + Headless CMS for **CITC – The Hub of IT Pvt. Ltd.**
> Root folder: `citcbuild/`
> This file is the entry point. Read it fully before writing any code.

---

## 1. What you are building

A **single-website, fully admin-controlled IT company website** (Admin Update v2) made of three apps:

1. **Public website** (`apps/web`): server-rendered and SEO/GEO-optimised. Every piece of content, every section, the theme and the colours come from the database.
2. **Admin panel** (`apps/admin`): a CMS that controls everything. It has a page builder, its own block editor, a theme engine, menus, media, forms, SEO, users and roles.
3. **API + worker** (`apps/api`): the REST API, plus a background worker for image compression, email and scheduled publishing.

Each deployment serves **one website / domain** (e.g. `citc.in` with admin at `admin.citc.in`). Deploying for another domain is a separate deployment instance. This eliminates tenant isolation bugs, removes site-switcher confusion, and provides clean, dedicated operations.

---

## 2. Read the docs in this order

| # | File | Purpose |
|---|------|---------|
| 0 | `docs/00_OVERVIEW.md` | Scope, decisions, glossary |
| 1 | `docs/01_ARCHITECTURE.md` | Monorepo layout, stack, single-site flow, caching |
| 2 | `docs/02_DATABASE.md` | Prisma schema (source of truth for data) |
| 3 | `docs/03_API.md` | Endpoints, auth, RBAC, validation, error format |
| 4 | `docs/04_MEDIA.md` | `uploads/` folder structure, compression pipeline |
| 5 | `docs/05_THEME_ENGINE.md` | Design tokens, presets, CSS variables |
| 6 | `docs/06_SECTIONS_PAGE_BUILDER.md` | Section registry, schemas, page builder |
| 7 | `docs/07_CONTENT_EDITOR.md` | The CITC block editor (TipTap-based) |
| 8 | `docs/08_FRONTEND.md` | Public site layout, pages, responsiveness |
| 9 | `docs/09_ADMIN_PANEL.md` | Every admin module and screen |
| 10 | `docs/10_SEO_GEO.md` | SEO, schema.org, sitemap, llms.txt, local SEO |
| 11 | `docs/11_FORMS_LEADS.md` | Form builder, submissions, careers |
| 12 | `docs/12_SECURITY_PERFORMANCE.md` | Security rules, performance budgets, a11y |
| 13 | `docs/13_DEVOPS.md` | Docker (local + production), env, migrations, backups |
| 14 | `docs/14_BUILD_PLAN.md` | **Phased task list with acceptance criteria. Execute it in order.** |
| 15 | `docs/15_ADMIN_UPDATE_V2.md` | **Admin Update v2: single-site CMS, media picker, table actions** |

---

## 3. Non-negotiable rules

1. **Same code for local and production.** Only `.env` values differ. Never write `if (dev)` hacks that change behaviour. Local Postgres and Redis run in Docker, exactly as in production.
2. **Validate all config at boot** with Zod (`packages/config`). If a required env var is missing, the app must fail fast with a clear message.
3. **TypeScript strict mode everywhere.** No `any` unless it is commented and justified.
4. **Shared types and schemas** live in `packages/shared`, as Zod schemas with inferred types. The API, admin and web all import from there. Never duplicate a schema.
5. **Every DB row that belongs to a site has `siteId`.** Every query is scoped by site. Write a Prisma extension or helper that enforces this, and never trust a `siteId` sent by the client without checking the user's access to that site.
6. **No hard-coded content, colours or text on the public site.** Everything is read from the API. The only exceptions are fallback defaults in the theme presets and the seed data.
7. **Media is stored on our own server only**, under the `UPLOAD_DIR` folder, organised as described in `docs/04_MEDIA.md`. No third-party storage.
8. **Never render raw user HTML** without sanitising it (see `docs/12_SECURITY_PERFORMANCE.md`).
9. **Mobile-first and responsive from 320px to 2560px+.** Test every section at 360, 768, 1024, 1440 and 1920 px.
10. **Database changes only through Prisma migrations**: `prisma migrate dev` locally and `prisma migrate deploy` in production. Never use `db push` in production.
11. **Commit in small logical steps** with conventional commit messages (`feat:`, `fix:`, `chore:`).
12. **Do not invent new features** outside these docs without writing them in `docs/DECISIONS.md` first.

---

## 4. How to work

1. Create `PROGRESS.md` at the root. Before starting a phase, copy that phase's checklist from `docs/14_BUILD_PLAN.md` into it. Tick items as you complete them.
2. After each phase, run lint, typecheck, tests and the build, then start the stack and verify the phase's **acceptance criteria**. Fix any failures before moving on.
3. Record every non-obvious decision in `docs/DECISIONS.md` as date, decision and reason.
4. If something in the docs is contradictory or impossible, pick the most reasonable option, log it in `DECISIONS.md`, and continue.
5. Keep `README.md` updated with the setup commands that actually work.

## 5. Definition of Done (whole project)

- `docker compose up -d` followed by `pnpm dev` runs everything locally on a fresh clone, following the README.
- `docker compose -f docker-compose.prod.yml up -d --build` runs the production stack on a VPS.
- A super admin can create a new Site, attach a domain, choose a theme, build pages from sections, write content in the editor, upload media and publish. The public site then reflects the change within seconds.
- Lighthouse scores are 90+ for Performance, Accessibility, Best Practices and SEO on the home page, on both mobile and desktop.
- All acceptance criteria in `docs/14_BUILD_PLAN.md` pass.
