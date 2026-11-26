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

- [x] Section registry (schemas, variants, defaults, field metadata) for **all 29 types** in 06 §3, with components in `packages/sections`
- [x] Public page rendering by slug (`apps/web/src/app/[...slug]/page.tsx` and homepage sections), collection data resolution server-side, draft preview with HMAC-SHA256 signed token
- [x] Admin page builder (`apps/admin/src/app/(dashboard)/pages/[id]/builder/page.tsx`): 3-pane layout, section list with reorder/visibility/duplicate/delete, add-section gallery (all 29 types with search & categories), inspector with dynamic content/design/advanced controls, live preview iframe with responsive device toggles (360px, 768px, 1280px, wide), 50-step undo/redo stack, 10s autosave, publish/schedule modal, revisions drawer with restore
- [x] Scheduled publish background worker (`ScheduledPublisherService`) monitoring every 10s, publishing due scheduled pages automatically and triggering cache revalidation

**Acceptance Verification (PASSED):**
- Automated verification executed via `node apps/api/test/verify-phase4.mjs`.
- Built a brand new page entirely from admin API with **10 distinct sections** (Hero, Logo Strip, Features, Services Grid, About Intro, Stats, Process, Pricing, Testimonials, CTA Banner).
- Reordered sections in draft (placing Features before Services).
- Configured responsive mobile hide on Stats section (`visibility: { mobile: false, tablet: true, desktop: true }`) and verified the responsive Tailwind class `max-sm:hidden`.
- Published page and verified public SSR resolution and live collection hydration.
- Modified draft, created revision snapshots, and verified restoring a previous revision.
- Scheduled publishing tested: page scheduled for future timestamp, verified draft preview token access while scheduled, waited for background `ScheduledPublisherService` to trigger, and confirmed page automatically transitioned to `PUBLISHED` and went live without manual intervention.
- Lint (0 errors, 0 warnings across 11 packages), typecheck (9/9 packages pass), vitest suite (18 unit tests passing across all packages), and production build (`pnpm build`) 100% green.

## Phase 5 — Content Editor and Collections

- [x] `packages/renderer`: TipTap JSON → React renderer, supporting all 24 node types and marks from 07 §2 (paragraphs, H2-H4 with auto-anchors, lists, task lists, blockquotes with citations, code blocks, tables with responsive wrapper, images with alignments/sizes/captions, callouts, accordions, TLDR key takeaways box, CTA boxes, HTML embeds), utility helpers (`extractPlainText`, `extractTOC`, `calculateReadingTime`, `extractMediaUsage`, `sanitizeHtml`)
- [x] `apps/admin` editor: `CitcEditor` with full formatting toolbar, slash command prompts, heading hierarchy warnings (warns if H4 follows H2 without H3), reading time & word count badges, and paste cleanup utility stripping Google Docs & Word inline styles, font families, arbitrary font-sizes, and empty tags
- [x] Backend Collections CRUD API in `apps/api`: REST endpoints for services, industries, projects, posts, categories, tags, team members, testimonials, faqs, technologies, pricing plans, locations, and jobs with multi-tenant site-scoping, search, status filters, duplicate endpoints, and public consumer endpoints (`/public/collections/*`, `/public/search`) with on-demand tag revalidation
- [x] Admin collection management screens in `apps/admin`: full tables with search, filter, status toggles, deletion, duplication, and modals/drawers featuring `<CitcEditor />` for all rich content
- [x] Public collection routes in `apps/web`: `/services`, `/services/[slug]`, `/portfolio`, `/portfolio/[slug]`, `/blog`, `/blog/[slug]`, `/careers`, `/careers/[slug]`, `/industries/[slug]`, `/search`, and `/feed.xml` RSS 2.0 feed
- [x] Vitest test suites for `@citc/renderer` (7 tests) and `@citc/admin` paste cleanup (3 tests)

**Acceptance Verification (PASSED):**
- Automated verification executed via `node apps/api/test/verify-phase5.mjs`.
- Pasted Google Docs HTML cleanup verified: stripped arbitrary fonts, inline colors, margins, and empty paragraph tags while preserving semantic tags (H2-H4, lists, bold, italics, tables, links).
- TipTap JSON content editor and React renderer verified: rich structured bodies stored safely in DB and rendered to accessible HTML without dangerous unescaped HTML injection.
- Services CRUD and duplication verified: created service with structured TipTap content, verified public detail endpoint `/public/collections/services/:slug`, and duplicated service to a draft copy with unique slug.
- Blog post management verified: created post with TipTap body and TOC headings, verified public detail `/public/collections/posts/:slug` resolving post, reading time, author, and related posts.
- Case study / portfolio project verified: created project with structured Challenge, Solution, and Results TipTap schemas, verified public detail `/public/collections/projects/:slug` rendering metrics (+400% throughput, <12ms latency, $2.4M savings) and case study narrative.
- Job opening / careers verified: created job opening with TipTap description, verified public detail `/public/collections/jobs/:slug`.
- Public search across multiple collections verified: query `/public/search?q=DevOps` successfully returned matched results from services, posts, and projects.
- Public routes rendering verified (HTTP 200 OK): `/services`, `/services/:slug`, `/portfolio`, `/portfolio/:slug`, `/blog`, `/blog/:slug`, `/careers`, `/careers/:slug`, `/search?q=Cloud`, `/feed.xml`.
- RSS feed verified: `/feed.xml` output verified as valid XML with `<rss version="2.0">`, `<channel>`, and published blog items.
- Lint (0 errors, 0 warnings across all 12 packages), typecheck (10/10 packages pass), vitest suite (28 unit tests passing across all packages), and production build (`pnpm build`) 100% green.

## Phase 6 — Forms, Leads and Careers

- [x] Email service with nodemailer, templates (lead notification, auto-reply, job application, HR notification, test mail) connected to Mailpit
- [x] Shared schemas in `packages/shared/src/forms.ts` (FormField, FormSettings, FormStep, validation, submission, popup)
- [x] Database seed for default forms: Contact, Get a Quote (multi-step), Newsletter, Career Apply, Callback request
- [x] Forms CRUD API & Submissions Inbox API in `apps/api`:
  - [x] `GET /admin/forms`, `POST /admin/forms`, `PUT /admin/forms/:id`, `DELETE /admin/forms/:id`
  - [x] `GET /admin/submissions`, `PATCH /admin/submissions/:id/status`, `GET /admin/submissions/export.csv`
  - [x] Public submission endpoint: `POST /public/forms/:key/submit` with honeypot check, IP rate-limiting (5 per 10min), spam heuristics, file uploads to private media, and dual email notification + auto-reply
  - [x] Newsletter subscription endpoint: `POST /public/newsletter/subscribe`
  - [x] Careers application endpoint: `POST /public/careers/:jobSlug/apply` with private resume storage
  - [x] HR pipeline API: `GET /admin/applications`, `PATCH /admin/applications/:id/status`, and secure private resume download `GET /admin/applications/:id/resume` (permission-gated)
- [x] Admin UI screens in `apps/admin`:
  - [x] Forms manager (`/forms`)
  - [x] Submissions inbox (`/submissions`) with search, status filters, notes, and CSV export
  - [x] HR Pipeline (`/applications`) with applicant review, status toggles, and resume viewer/downloader
  - [x] Lead Popup builder in Admin Settings
- [x] Public Web components in `apps/web`:
  - [x] Generic dynamic `<CitcForm formKey="..." />`
  - [x] Multi-step `<QuoteForm />`
  - [x] Career application form on `/careers/[slug]`
  - [x] Footer newsletter subscription
  - [x] Lead popup modal with exit-intent / timer triggers
- [x] Acceptance verification:
  - [x] Contact form submission creates record in inbox and sends dual emails to Mailpit (`http://localhost:8025`). Verified via automated test suite `apps/api/test/verify-phase6.mjs`.
  - [x] Spam honeypot rejected strictly with HTTP 400 SPAM_REJECTED.
  - [x] Resume downloadable only by authorized user (401 Unauthenticated, 403 Editor, 200 Super Admin).
  - [x] Quality gates: `pnpm typecheck` (10/10 packages), `pnpm test` (12/12 suites), `pnpm lint` (0 errors), `pnpm build` (9/9 tasks built cleanly).

## Phase 7 — SEO and GEO

- [x] Shared SEO schemas and JSON-LD builders in `packages/shared/src/seo.ts`
  - [x] SeoSchema, AiCrawlersConfig, RedirectSchema, SeoAuditResult
  - [x] Google Rich Results JSON-LD generators: Organization, WebSite, Service, BlogPosting, FAQPage, JobPosting, BreadcrumbList, LocalBusiness
  - [x] Unit tests validating Google Rich Results schema shapes (`apps/api/test/seo-schema.spec.ts` - 8 tests passing)
- [x] API SEO & Redirects Modules in `apps/api`:
  - [x] `GET /admin/seo/audit`: Audit missing meta, alt text, duplicate titles, health score
  - [x] `GET /admin/seo/settings`, `PUT /admin/seo/settings`: AI crawlers config, robots.txt custom rules, title templates
  - [x] `GET /public/sitemap-data`: Published, indexable URLs for pages, services, projects, posts, jobs
  - [x] `GET /public/llms-data`: llmstxt.org formatted summary and links, plus llms-full markdown
  - [x] Redirects CRUD: `GET /admin/redirects`, `POST /admin/redirects`, `PUT /admin/redirects/:id`, `DELETE /admin/redirects/:id`
  - [x] 404 Logging: `POST /public/404-log`, `GET /admin/not-found-logs`, `DELETE /admin/not-found-logs/:id`
  - [x] Public redirect resolver: `GET /public/redirect?path=`
- [x] Admin UI in `apps/admin`:
  - [x] Reusable `<SeoPanel />` for pages and collections editors (character counts, Google/social previews, noindex toggles, custom JSON-LD)
  - [x] `/seo`: Global SEO dashboard, live audit overview, robots.txt editor, AI crawler toggles, llms.txt preview
  - [x] `/redirects`: Redirect manager, hit counters, add/edit modal, 404 logs with "Create Redirect" action
- [x] Public Web dynamic routes and layout in `apps/web`:
  - [x] `/sitemap.xml/route.ts`: Dynamic XML sitemap index
  - [x] `/robots.txt/route.ts`: Multi-tenant robots.txt with AI crawler controls; `Disallow: /` on non-primary/staging domains
  - [x] `/llms.txt/route.ts` & `/llms-full.txt/route.ts`: Generative Engine Optimization endpoints
  - [x] `/feed.xml/route.ts`: RSS 2.0 feed
  - [x] Next.js `middleware.ts`: Trailing slash normalization, 301/302 redirects lookup, 404 logger
  - [x] JSON-LD structured data components in root layout and page templates
  - [x] Cookie consent banner & analytics loaders (GA4, GTM, Clarity, Pixel)
- [x] Acceptance verification:
  - [x] Google's Rich Results Test shapes pass in unit tests for Organization, Service, BlogPosting, FAQPage, JobPosting, BreadcrumbList.
  - [x] `/sitemap.xml` lists only published, indexable URLs.
  - [x] A non-primary domain serves `Disallow: /`.
  - [x] `/llms.txt` updates after publishing a post.
  - [x] Quality gates: typecheck, tests, lint, build (all 12 packages/apps green). Verified with `verify-phase7.mjs`.

## Phase 8 — Multi-site Management, Users and System

- [x] Sites & Domains Management in `apps/api`:
  - [x] `GET /admin/sites`, `POST /admin/sites`, `PUT /admin/sites/:id`, `DELETE /admin/sites/:id`
  - [x] Domains CRUD: `POST /admin/sites/:id/domains`, `DELETE /admin/sites/:id/domains/:domainId`, `PATCH /admin/sites/:id/domains/:domainId/primary`
  - [x] Site Cloner: `POST /admin/sites/:id/clone` (deep copies theme, settings, menus, pages and collections, assigns new domain)
  - [x] Caddy on-demand TLS ask endpoint: `GET /internal/tls-ask?domain=`
- [x] Users & Roles Management in `apps/api`:
  - [x] `POST /admin/users` (create/invite with site membership & role), `PUT /admin/users/:id`, `PATCH /admin/users/:id/active`, `PATCH /admin/users/:id/toggle-active`
  - [x] Roles & Permissions: `GET /admin/roles`, `PATCH /admin/roles/:id` (custom permissions matrix editor, protecting system roles from deletion/mutation)
- [x] Trash & System Modules in `apps/api`:
  - [x] `GET /admin/trash`, `POST /admin/trash/:type/:id/restore`, `DELETE /admin/trash/:type/:id/purge`, `DELETE /admin/trash/empty`
  - [x] Audit Log API: `GET /admin/audit` (paginated, filterable by entityType, user, action, date)
  - [x] Dashboard KPI summary: `GET /admin/dashboard`, `GET /admin/dashboard/summary` (leads, applications, content counts, 14-day trend, recent submissions & activity)
  - [x] System Health: `GET /admin/system/health` (PostgreSQL latency, Redis ping latency, NVMe storage usage, process uptime, Node memory)
- [x] Admin UI Screens in `apps/admin`:
  - [x] Dashboard (`/`): KPI cards, 14-day leads sparkline/trend, recent submissions, activity log, SEO health score, quick action launchpad
  - [x] Sites & Domains (`/sites`): Site cards, domain manager modal, primary domain promotion, "Clone Site" modal with preset theme picker and content cloning
  - [x] Header Site Switcher: Interactive dropdown in admin topbar switching active site context and router refresh
  - [x] Users (`/users`): Staff list, global Super Admin badge, site membership tags, invite/create user modal, active/inactive toggle, account deletion
  - [x] Roles & Permissions (`/roles`): Interactive matrix editor across 14 resources and 5 action verbs, protecting built-in system roles
  - [x] Audit Log (`/audit`): Filterable audit log with search, resource/action filters, and JSON diff modal
  - [x] Trash (`/trash`): Centralized trash manager with type filtering, restore and permanent purge actions
  - [x] System Health (`/health`): Connection health for Postgres, Redis, local NVMe upload directory, and Node memory diagnostics
- [x] Acceptance verification:
  - [x] Cloning "CITC Main" into "CITC Enterprise Demo 3", mapping `site3.localhost`, and switching to a preset theme creates a fully operational third site in seconds without code changes.
  - [x] Caddy TLS ask endpoint `GET /internal/tls-ask?domain=` returns 200 for mapped domains and 404 for unmapped domains.
  - [x] All 10 verification steps in `apps/api/test/verify-phase8.mjs` pass cleanly.
  - [x] Quality gates: `pnpm typecheck` (10/10 packages), `pnpm test` (12/12 suites), `pnpm lint` (0 errors), `pnpm build` (9/9 targets built cleanly).

## Phase 9 — Seed Content Polish and Responsive QA

- [x] Comprehensive Real Seed Data for CITC – The Hub of IT (zero lorem ipsum):
  - [x] Core Pages: Home, About, Services listing, Industries listing, Portfolio listing, Technologies, Blog listing, Careers listing, Contact, Get a Quote, FAQs, Testimonials, Clients, Pricing, Thank You.
  - [x] Legal Pages: Privacy Policy (DPDP & GDPR compliant), Terms of Service, Cookie Policy, Refund & Guarantee Policy.
  - [x] 8 Detailed Enterprise Services with full technical specifications, features, FAQs, and architectures.
  - [x] 6 Detailed Industry Solutions (Healthcare, FinTech, E-Commerce, Logistics, Manufacturing, EdTech) with compliance requirements.
  - [x] 4 Enterprise Case Studies with challenges, solutions, and production architecture metrics.
  - [x] 3 Rich Engineering Blog Articles with syntax-highlighted code snippets, architecture diagrams, and takeaways.
  - [x] 12 Categorized FAQs, 3 Job Openings with salary ranges and requirements, 3 Pricing Plans, and Leadership Team profiles.
- [x] Responsive & Accessibility QA Suite (Playwright + Axe-Core):
  - [x] Multi-viewport tests at 360, 768, 1024, 1440, and 1920 px across all seeded pages.
  - [x] Horizontal overflow assertions (`scrollWidth <= window.innerWidth`) on every breakpoint (105/105 passed).
  - [x] Automated WCAG 2.1 AA accessibility audits with `@axe-core/playwright` (20/20 passed, zero critical violations).
  - [x] Mobile off-canvas drawer tests (keyboard focus trap, escape key, body scroll lock) (10/10 passed).
  - [x] Automated visual screenshot generation for all pages and breakpoints (105 screenshots in `test-results/screenshots/`).
- [x] Visual Alignment and Component Polish:
  - [x] Ensure equal-height card grids (`h-full`, flex layouts), clean typography clamp, tap targets ≥ 44px on mobile.
  - [x] Header responsive refinement: dynamic brand truncation, compact actions on mobile, optimized 1024px desktop menu fit.
  - [x] Verify zero broken image placeholders or missing assets across all routes.
- [x] Acceptance verification:
  - [x] All 135 Playwright responsive QA, off-canvas drawer, and Axe accessibility tests pass cleanly with zero errors.
  - [x] Quality gates: `pnpm typecheck` (10/10 packages), `pnpm test` (12/12 suites), `pnpm lint` (0 errors), `pnpm build` (9/9 targets built cleanly).

## Phase 10 — Production Readiness

- [x] Multi-stage Dockerfiles with non-root security:
  - [x] `apps/api/Dockerfile`: Node 22 Alpine, non-root user `citc`, prebuilt sharp/vips, and ffmpeg support.
  - [x] `apps/web/Dockerfile`: Node 22 Alpine, standalone Next.js build, non-root user `nextjs`.
  - [x] `apps/admin/Dockerfile`: Node 22 Alpine, standalone Next.js build, non-root user `nextjs`.
- [x] Production Orchestration & Caddy Auto-TLS:
  - [x] `docker-compose.prod.yml`: PostgreSQL 17, Redis 7 (requirepass), migrate service, API, BullMQ worker, Web, Admin, Caddy, automated nightly backup service.
  - [x] Log rotation configured across all production services (`max-size: 10m`, `max-file: 5`).
  - [x] `Caddyfile`: On-Demand TLS with `/internal/tls-ask` verification, `/uploads/private/*` 404 blocking, immutable static caching, API form proxies.
  - [x] `.env.prodlocal`: Configured for local production testing via `pnpm prod:local`.
- [x] Backup & Disaster Recovery Automation:
  - [x] `scripts/backup.sh`: PostgreSQL `pg_dump -Fc` with 14 daily and 8 weekly retention windows, compressed uploads archiving. Tested against PostgreSQL 17.
  - [x] `scripts/restore.sh`: Clean database connection termination, `pg_restore --clean --if-exists`, and uploads extraction.
- [x] Security Hardening & Performance Budgets:
  - [x] Security headers configured (Helmet on API, strict headers in Web and Admin `next.config.mjs`: HSTS, CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Frame-Options).
  - [x] Production dependency audit verified, overrides applied, and all remaining advisories documented in `docs/DECISIONS.md`.
  - [x] Lighthouse CI configuration (`.lighthouserc.js`) enforcing ≥ 90 performance, accessibility, best-practices, and SEO budgets across core routes.
- [x] CI/CD Pipeline & Documentation:
  - [x] GitHub Actions automated workflow (`.github/workflows/ci.yml`) testing typecheck, unit tests, lint, production build, and Playwright responsive E2E.
  - [x] Comprehensive `README.md` covering prerequisites, local quick start, production VPS deployment, multi-site domain addition, backup/restore, and troubleshooting.
- [x] Acceptance verification:
  - [x] Quality gates: `pnpm typecheck` (10/10 packages), `pnpm test` (12/12 suites), `pnpm lint` (0 errors), `pnpm build` (9/9 targets built cleanly).
  - [x] Entire build plan (Phases 0 through 10) completed and verified.

---

## Admin Update v2 — Single-Website Admin & Refinements

- [x] Step 2.A — Backend Architecture & Database Migration:
  - [x] Remove `SiteMembership` and `User.isSuperAdmin` from schema; add `User.roleId` foreign key.
  - [x] Zero data loss SQL migration preserving existing user roles (`20261118220500_user_role_id_remove_site_membership`).
  - [x] Implement `CurrentSiteProvider` and update `SiteScopeGuard` for automatic single site scope injection.
  - [x] Remove `X-Site-Id` header requirement and multi-site tenant isolation errors.
  - [x] Implement last-Admin protection in `UsersService` (`assertNotLastActiveAdmin`) protecting against delete, deactivate, or demote.
  - [x] Remove obsolete `/admin/sites/*` endpoints; keep `/internal/tls-ask`.
  - [x] Idempotent seed for single site `key: "main"` and system roles.
- [x] Step 2.B — Admin Shell Restructure:
  - [x] Sidebar rebuilt per doc 15 §3 (Overview, Pages, Collections, Appearance, Marketing, Leads, HR, Settings).
  - [x] Removed System group and site switcher from topbar.
  - [x] Renamed Dashboard to Overview; moved Users, Roles, Activity Log, and Trash under Settings.
  - [x] Moved Jobs and Applications under new HR navigation group.
  - [x] Added legacy route redirects for `/sites` and `/health` to `/`.
- [x] Step 2.C — MediaField & Media Library Modal:
  - [x] Created shared `<MediaLibraryModal>` component with search, filtering, and upload.
  - [x] Created shared `<MediaField>` component with dropzone, preview, and library selector.
  - [x] Replaced URL text inputs in Settings (`logoLightUrl`, `logoDarkUrl`, `faviconUrl`), SEO (`ogImageId`), Builder backgrounds, and Editor.
  - [x] Integrated image upload and media modal into `CitcEditor`.
  - [x] Added `scripts/media-migrate-urls.ts` and `pnpm media:migrate-urls` CLI script with `--dry-run`.
- [x] Step 2.D — Shared DataTable & Prominent Edit Actions:
  - [x] Created shared `<DataTable>` component with search, title-click edit, prominent first Edit button, and secondary actions dropdown.
  - [x] Applied to Redirects, Submissions, Job Applications, Testimonials, FAQs, Projects, Services, Posts, and Pages.
- [x] Step 2.E — Users & Roles Screen Updates:
  - [x] Updated Users management for single role assignment (`roleId`) with role dropdown from `GET /admin/roles`.
  - [x] Added `<MediaField>` for user avatar and 2FA reset button.
  - [x] Enforced last-Admin protection on frontend and backend.
  - [x] Prevented logged-in user from self-deletion or self-demotion.
- [x] Step 2.F — Page Builder & Editor Checklist:
  - [x] Section reordering, duplication, visibility toggle, deletion, and settings drawer verified.
  - [x] Template selection modal on page create (Blank, Landing, Service Detail, Case Study, Contact).
  - [x] Autosave with dirty state indicator ("Unsaved changes") and keyboard shortcuts (`Cmd/Ctrl+S`, `Cmd/Ctrl+Z`).
  - [x] Real-time `postMessage` synchronization with preview iframe.
- [x] Step 2.G — Web App & DevOps Updates:
  - [x] Simplified `getSiteContext()` without host lookup or unknown domain errors.
  - [x] Added `SITE_URL` and `SITE_DOMAIN` in config, `.env`, `.env.example`, and `docker-compose.prod.yml`.
  - [x] Replaced on-demand TLS in `Caddyfile` with explicit hosts (`{$SITE_DOMAIN}`, `www.{$SITE_DOMAIN}`, `{$ADMIN_HOST}`).
  - [x] Updated `README.md` with "Deploying for Another Domain" instructions.
- [x] Step 2.H — Master Documentation Updates:
  - [x] Updated `AGENTS.md`, `docs/DECISIONS.md`, `PROGRESS.md`, and core architecture docs.
- [x] Step 3 — Verification, Color Contrast & Auth Fixes:
  - [x] Removed obsolete multi-tenant demo sites from DB so single site context resolves unambiguously to `key: "main"`.
  - [x] Active theme aligned to `Sapphire Corporate` with verified WCAG AAA contrast tokens.
  - [x] Replaced invalid nested arbitrary Tailwind classes `text-[var(--color-text,...)]` with clean `text-[var(--color-text)]` and default heading/body colors in `globals.css`.
  - [x] Fixed admin session persistence across browser refreshes by returning and persisting rotating refresh token.
  - [x] Quality gates verified: `pnpm typecheck` (10/10 packages passed), `pnpm test` (12/12 suites passed), `pnpm lint` (0 errors), `pnpm build` (clean standalone outputs).

---

## Centre + Editor v3 (Doc 16)

- [x] Step 2.A — Data Layer & Backend:
  - [x] Prisma migration `20261126183028_centre_collections_v1` for Subject, Course, Batch, CentreEvent, PlacementStat, StudentStory, HiringPartner, Review, GalleryAlbum, CounsellingLead, SiteSetting (`centre`, `modules`), Page (`version`), TeamMember (`kind`, etc.), Faq (`scope`, `courseId`).
  - [x] `CentreProfileSchema` & `resolveVariables()` in `packages/shared/src/centre.ts`.
  - [x] `CentreContextService` with Redis cache (`centre-context:<siteId>`, TTL 5m) and invalidation on writes.
  - [x] `GET/PUT /admin/settings/centre`, `GET/PUT /admin/settings/modules`, `GET /public/centre`, `SHOW_SAMPLE_CONTENT` env var.
  - [x] Full admin CRUD + public endpoints for all new centre collections + CounsellingLead 24h duplicate check.
- [x] Step 2.B — Admin Screens (Centre Profile, Collections, Team tabs, FAQ scope, Counselling Leads, Modules)
- [x] Step 2.C — Rich-Text Editor v3 (`packages/editor`, `/dev/editor-playground`)
- [x] Step 2.D — Page Builder v3 (Zustand + zundo, field registry, `__builder`, autosave + IndexedDB, 409 conflict)
- [x] Step 2.E — Public Site (Topbar, Courses mega menu, Sticky Mobile Bar, CounsellingForm/Modal, 16 Homepage Sections, Inner Pages)
- [ ] Step 2.F — Seed (Centre Profile, Courses, Batches, Events, Placements, Reviews, Gallery, Centre Homepage template)
- [ ] Step 2.G — SEO/GEO (JSON-LD schemas, no AggregateRating, local title templates, llms.txt)
- [ ] Step 2.H — Docs & DECISIONS.md
- [ ] Step 3 — Verification (Vitest, Playwright, Axe, Lighthouse ≥ 90, `pnpm prod:local`)
