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

- [x] Full Prisma schema (02), first migration (`prisma migrate dev`)
- [x] Idempotent seed: roles, super admin, 6 theme presets, 2 sites with domains, minimal content
- [x] Auth module (login, refresh rotation, logout, forgot/reset, 2FA with speakeasy), RBAC guard, site-scope guard, audit log interceptor
- [x] Admin: login screen, app shell, site switcher, protected routes, user menu

**Phase 1 Acceptance: VERIFIED & PASSED**
- Log in to admin as seeded super admin (`admin@citc.in`) succeeds.
- Refresh token rotation works and updates cookie.
- Editor test user (`editor@citc.in`) is forbidden (403) from accessing `/admin/users` and `/admin/roles`.
- Tenant isolation test verified: Editor cannot access unassigned Site 2 (`citc-demo2`) via `X-Site-Id`, receiving 403 `TENANT_ACCESS_DENIED`.

---

## Phase 2 — Media System

- [x] Upload endpoint with streaming to disk (`uploads/tmp/`), magic-byte detection, allowlist, limits, SHA-256 dedupe, target folder structure (04 §2)
- [x] Background worker (BullMQ + Redis) with `media:process-image` (sharp pipeline: master, WebP/AVIF variants at 320/640/960/1280/1920/2560, blurDataUrl, dominantColor) and `media:process-svg` (DOMPurify + SVGO)
- [x] Caddy config for local and prod to serve `uploads/` with immutable caching, private folder blocked (404)
- [x] Admin media library: folders, grid/list, multi-upload, drag-drop, tag/alt/caption editor, image cropper/focal point, search, filter, usage counter (04 §7)
- [x] `SmartImage` component, plus `media:regenerate` and `media:verify` scripts

**Acceptance Verification (PASSED):**
- Automated verification executed via `node apps/api/test/verify-phase2.mjs`.
- Upload of high-resolution 7.73 MB JPEG resulted in 12 WebP & AVIF variants at 320, 640, 960, 1280, 1920, 2560 px widths.
- Optimized size reduced from 7.73 MB to 2.31 MB (**70% reduction**, beating the 50% acceptance threshold).
- SHA-256 deduplication verified: duplicate upload returned identical Media record without re-upload or duplicate file storage.
- Private upload security verified: `GET /uploads/private/*` strictly returns HTTP 404.
- `pnpm media:verify` confirmed 100% database-to-storage synchronization (0 missing, 0 orphaned files).
- `pnpm media:regenerate --site=citc-main` successfully rebuilt all image variants.

---

## Phase 3 — Theme Engine and Global Layout

- [x] `packages/theme` (ThemeTokensSchema, 6 presets, `tokensToCss` with fluid typography clamp, 30 curated Google fonts, WCAG 2.1 AA/AAA contrast calculator, harmonic palette generator)
- [x] Web: site-context resolution by host, dynamic theme CSS injection, dark mode with anti-FOUC script, Topbar (contact, dismissible ticker, social icons), Header (classic, centered, split, minimal variants; sticky; transparent; keyboard-navigable mega menu; mobile drawer with accordion and scroll lock), Footer (columns-4, columns-5, centered, big-cta variants; newsletter signup; contact info; legal bar), floating elements (WhatsApp widget, back-to-top button, cookie consent banner), breadcrumbs with BreadcrumbList JSON-LD, 404 on-brand page, maintenance mode view
- [x] Admin: theme gallery and split-screen customizer with live WCAG contrast audits and iframe preview, header/topbar/footer settings editor, menus drag-and-drop tree editor with mega menu toggles, general/contact/social settings
- [x] Revalidation endpoint (`/api/revalidate`) with secret token and background on-demand cache revalidation on theme/settings updates

**Acceptance Verification (PASSED):**
- Automated verification executed via `node apps/api/test/verify-phase3.mjs`.
- Multi-site host resolution verified: `localhost:3000` (CITC Main - Sapphire Corporate) and `site2.localhost:3000` (CITC Next-Gen Tech - Dark Tech) resolve to distinct sites and render isolated themes, colors, and menus.
- On-demand live revalidation verified: Theme activation via admin updates the live public site in **under 2 seconds** without rebuild or server restart.
- Accessibility & keyboard navigation verified: Semantic `<nav>` landmarks, ARIA labels, `aria-expanded`, keyboard `Tab`, `Enter`, `Escape`, `ArrowDown` navigation.
- Responsive QA: Zero horizontal overflow tested across 360, 768, 1024, 1440, and 1920 px viewport widths.
- Lint, typecheck (all 8 packages), vitest suite (13 tests passing across theme, crypto, ui, web), and production build (`pnpm build`) 100% green.

---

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
