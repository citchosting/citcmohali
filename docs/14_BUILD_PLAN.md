# 14 — Build Plan (execute in order)

Each phase ends with **verification**: lint, typecheck, tests and build all pass, the stack runs, and the acceptance criteria are checked manually or with tests. Do not start the next phase until the current one passes. Track progress in `PROGRESS.md`.

---

## Phase 0 — Monorepo and infrastructure
- [ ] pnpm workspace + Turborepo + shared tsconfig/eslint/prettier, Node LTS pinned in `.nvmrc` and `engines`
- [ ] `packages/config` with Zod env validation, `.env.example`, `gen:secrets` script
- [ ] `docker-compose.yml` (postgres 17, redis 7, mailpit)
- [ ] `.gitignore` (node_modules, .env*, uploads/, dist, .next)
- [ ] Scaffold apps: `api` (NestJS), `web` (Next.js), `admin` (Next.js), each with a working hello page or route
- [ ] `packages/db` with Prisma connected to the local Docker Postgres

**Acceptance:** `pnpm infra:up && pnpm dev` starts all three apps. `GET localhost:4000/health` returns `ok` for the DB and Redis. Removing an env var makes the app fail with a clear message.

## Phase 1 — Database, seed and auth
- [ ] Full Prisma schema (02), first migration
- [ ] Idempotent seed: roles, super admin, 6 theme presets, 2 sites with domains, minimal content
- [ ] Auth module (login, refresh rotation, logout, forgot/reset, 2FA), RBAC guard, site-scope guard, audit log interceptor
- [ ] Admin: login screen, app shell, site switcher, protected routes, user menu

**Acceptance:** you can log in to the admin as the seeded super admin. The refresh flow works after the access token expires. An Editor test user cannot reach the users/roles API (403). A tenant isolation test passes.

## Phase 2 — Media system
- [ ] Upload endpoint, validation, dedupe, folder structure exactly as in 04 §2
- [ ] Worker with the sharp pipeline (master, WebP/AVIF variants, LQIP, dominant colour), quality modes, SVG sanitisation, private files
- [ ] Static serving locally (same headers as prod), private stream endpoint
- [ ] Admin media library (grid/list, drag upload with progress, virtual folders, alt/focal point/crop, usage, bulk actions, storage meter)
- [ ] `SmartImage` component, plus `media:regenerate` and `media:verify` scripts

**Acceptance:** uploading a 5 MB JPEG keeps `original.jpg` byte-identical (check the hash), creates the variants, and the optimised output is at least 50% smaller with no visible difference at 100% zoom. `/uploads/private/...` returns 404. A duplicate upload returns the same Media item.

## Phase 3 — Theme engine and global layout
- [ ] `packages/theme` (token schema, presets, `tokensToCss`, font allowlist)
- [ ] Web: site-context resolution by host, theme injection, dark mode, Topbar, Header (all variants, mega menu, mobile drawer), Footer (variants), floating elements, cookie consent, breadcrumbs, 404, maintenance
- [ ] Admin: theme gallery and editor with live preview and contrast checks, header/topbar/footer settings, menus drag-drop tree editor, general/contact/social settings
- [ ] Revalidation endpoint and the revalidate job

**Acceptance:** `localhost:3000` and `site2.localhost:3000` show different themes and menus. Changing the primary colour in the admin updates the live site within 5 seconds with no rebuild. The header and mega menu work with the keyboard only. There is no horizontal overflow at 360px.

## Phase 4 — Sections and page builder
- [ ] Section registry (schemas, variants, defaults, field metadata) for **all** types in 06 §3, with components in `packages/sections`
- [ ] Public page rendering by slug, collection data resolution server-side, draft preview with signed token
- [ ] Admin page builder: section list drag-drop, add-section gallery, auto-generated forms, live preview iframe with device toggles, autosave, undo/redo, publish/schedule, revisions, templates and saved sections
- [ ] Scheduled publish job

**Acceptance:** you can build a new page entirely from the admin with 10 different sections, reorder them, hide one on mobile only, schedule it for 2 minutes later, and it goes live on its own. Restoring a previous revision works.

## Phase 5 — Content editor and collections
- [ ] `CitcEditor` with every block, mark and UX feature in 07, editor profiles, paste cleanup
- [ ] `packages/renderer` (JSON → React, TOC, reading time, plain text, media usage)
- [ ] CRUD screens and APIs for every collection (02), including taxonomy, reorder, duplicate, trash
- [ ] Public routes: services, industries, portfolio (filters), blog (category/tag/author, related, share, RSS), careers, search
- [ ] Editable detail layouts

**Acceptance:** content pasted from a Google Doc with mixed formatting comes out clean and on-theme. Images inserted in the editor go through the media pipeline. All seeded collection pages render correctly at all 5 breakpoints.

## Phase 6 — Forms, leads and careers
- [ ] Form builder, public submission flow with captcha, honeypot and rate limit, email templates (Mailpit locally), submissions inbox, CSV export
- [ ] Multi-step Quote form, careers apply with private resume, HR pipeline, newsletter
- [ ] Lead popup builder

**Acceptance:** a contact form submission appears in the admin inbox and sends both emails (visible in Mailpit). A resume is downloadable only by a user with permission. Spam honeypot submissions are rejected.

## Phase 7 — SEO and GEO
- [ ] SEO panel on all entities, `generateMetadata`, all JSON-LD schemas (10 §3), sitemap index, robots.txt editor with AI crawler toggles, llms.txt and llms-full.txt, redirect manager, 404 log, SEO audit, analytics with consent

**Acceptance:** Google's Rich Results Test shapes (validated in unit tests) pass for Organization, Service, BlogPosting, FAQPage, JobPosting and BreadcrumbList. `/sitemap.xml` lists only published, indexable URLs. A non-primary domain serves `Disallow: /`. `/llms.txt` updates after publishing a post.

## Phase 8 — Multi-site management, users and system
- [ ] Sites and domains CRUD, clone site, the TLS ask endpoint, users and invites, roles matrix, audit log UI, trash, system health, dashboard KPIs and charts

**Acceptance:** cloning "CITC Main" into a new site, adding `site3.localhost` and switching its theme gives a fully working third site in under 2 minutes without code changes.

## Phase 9 — Seed content polish and responsive QA
- [ ] Realistic, professional seeded CITC content for every page (no lorem ipsum) and royalty-free placeholder images processed through the media pipeline
- [ ] Playwright: screenshots at 360/768/1024/1440/1920 for all seeded pages, overflow assertions, axe accessibility checks, keyboard navigation tests for menus and drawers
- [ ] Fix every visual misalignment found (consistent spacing, aligned grids, equal-height cards, no orphan headings)

**Acceptance:** all Playwright tests are green, and the screenshots are reviewed and consistent.

## Phase 10 — Production readiness
- [ ] Dockerfiles, `docker-compose.prod.yml`, Caddyfile, migrate service, backup service, log rotation, non-root users
- [ ] `pnpm prod:local` runs the full production stack locally (using `*.localhost` hosts and Caddy internal TLS)
- [ ] Security headers/CSP, rate limits verified, `pnpm audit` clean (or justified)
- [ ] Lighthouse CI ≥ 90 in all 4 categories (mobile + desktop) on the home, service, post and contact pages
- [ ] README: local setup, production deploy, adding a domain, backups/restore, troubleshooting
- [ ] Optional GitHub Actions CI

**Acceptance:** a fresh clone, followed by the README steps, runs both locally and in prod-local mode with zero manual fixes. A backup restore was tested once and is documented.
