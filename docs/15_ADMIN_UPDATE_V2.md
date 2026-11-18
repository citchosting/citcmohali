# 15 — Admin Update v2: Single-Website Admin

> **Priority:** where this document conflicts with any earlier doc (AGENTS.md, 01–14), **this document wins.**
> After implementing it, update the affected earlier docs so they stay accurate (see §10).

---

## 1. Summary of the change

The admin panel now controls **one public website only**. Each domain or brand is a **separate deployment** with its own database, uploads and admin, and each deployment can still pick its own theme, colours, content and sections from its admin.

Remove from the admin:
- the master admin / super admin concept
- the site switcher, "Add Site", "Clone Site" and domains management
- "Site access" and "Assign site" for users
- the **System** group in the sidebar

Add or change:
- the new sidebar structure (§3)
- the Pages module with a fully working editor (§4)
- **upload-button media fields everywhere**, with no URL-based image or file inputs (§5)
- an **Edit** action in every table (§6)
- a new **HR** group (§3)
- Users & Roles moved under Settings (§7)

---

## 2. Backend / data changes (keep them safe and minimal)

| Area | Change |
|---|---|
| `Site` table | **Keep** it, with exactly **one row** (seeded as `key: "main"`). This keeps every existing query and migration valid. |
| `siteId` columns | **Keep them.** The API injects the single site's id automatically through a `CurrentSite` provider, which loads it once and caches it. Remove the `X-Site-Id` header and every site check from the guards. The client never sends a site id. |
| `Domain` table | No longer used by the admin UI. Leave the table in place (no destructive migration). The public site uses the site URL from Settings → General (`siteUrl`) for canonicals and sitemaps. |
| Web host resolution | `apps/web` no longer looks up the site by host. It loads the single site context. Remove the unknown-domain 404 logic. |
| `SiteMembership` | **Remove.** Add `roleId` directly on `User`. Write a migration that copies each user's first membership role into `User.roleId`, then drops the table. |
| `User.isSuperAdmin` | **Remove.** The first seeded user gets the **Admin** role. |
| Roles | System roles are **Admin** (all permissions), **Editor**, **Author**, **SEO Manager** and **HR**. Custom roles are still allowed. Remove the `sites` and `domains` permissions. `settings.scripts` (custom head/body scripts) now belongs to Admin. |
| Safety rule | The **last active Admin** cannot be deleted, deactivated or demoted. The API enforces this, and the UI shows a clear message. |
| Endpoints removed | `/admin/sites/*` and `/admin/domains/*`, site clone, and the system health/backup UI endpoints. **Keep** `GET /health`, which Docker uses. Keep `/internal/tls-ask` only if Caddy still needs it (see §8). |
| Seed | Seeds one site, the roles, one Admin user (from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`), the theme presets and the demo content. Remove the second demo site and the `*.localhost` multi-site domains. |

All changes go through **Prisma migrations** (`migrate dev` locally, `migrate deploy` in production). Never use `db push`, and don't wipe data.

---

## 3. New admin sidebar (exact structure and order)

```
Overview
Pages
   ├─ All Pages
   ├─ Page Templates
   ├─ Saved Sections
   └─ Detail Layouts           (service / project / post / job detail page layouts)
Collections
   ├─ Services
   ├─ Industries
   ├─ Portfolio / Case Studies
   ├─ Blog Posts
   ├─ Blog Categories
   ├─ Blog Tags
   ├─ Team
   ├─ Testimonials
   ├─ Clients
   ├─ FAQs
   ├─ Technologies
   ├─ Pricing Plans
   ├─ Locations
   ├─ Awards
   └─ Media Library
Appearance                     (unchanged from current build)
   ├─ Themes
   ├─ Header & Topbar
   ├─ Footer
   ├─ Menus
   ├─ Floating & Popups
   └─ Custom CSS
Marketing
   ├─ SEO
   ├─ Redirects
   ├─ 404 Log
   └─ Newsletter Subscribers
Leads
   ├─ Forms
   └─ Submissions
HR
   ├─ Jobs                     (moved here from Collections)
   └─ Applications             (moved here from Leads)
Settings
   ├─ General                  (site name, site URL, tagline, logos, favicon, default OG image)
   ├─ Contact & Social
   ├─ Integrations             (GA4, GTM, Pixel, Clarity, captcha, chat embed)
   ├─ Scripts
   ├─ Email / SMTP
   ├─ Media                    (quality mode, max dimension, video optimisation)
   ├─ Cookie Consent
   ├─ Maintenance Mode
   ├─ Permalinks
   ├─ Users
   ├─ Roles & Permissions
   ├─ Activity Log
   └─ Trash
```

- **Remove** the System group entirely, along with the site switcher in the top bar.
- "Dashboard" is renamed **Overview** (same KPIs, charts and quick actions; remove the site-related widgets).
- Groups the user has no permission for are hidden. Items inside a group are hidden in the same way.
- The sidebar remembers which groups are expanded and collapsed (localStorage, wrapped in try/catch). The active item is highlighted, and the sidebar works collapsed (icons with tooltips) and on mobile as a drawer.
- Update the **Ctrl+K command palette** to match the new structure.
- Any old route (e.g. `/system/*`, `/sites/*`) redirects to `/overview`.

---

## 4. Pages module and editor: must be fully working

**All Pages**
- A table with a tree view for nested pages.
- Columns: Title, Slug, Status, Template, Last updated, Updated by, and row actions.
- Filters: status and template. Search is available.
- Bulk actions: publish, unpublish, move to trash.
- Row actions: **Edit**, Open builder, Preview, Duplicate, Set as homepage, View live, Move to trash.

**Page builder and editor.** Audit the current implementation and make every item below work end to end. Fix anything broken or half-done.
- [ ] Create page (blank or from template), set title and slug (auto-generated, editable, with a redirect suggestion when changed), parent, template.
- [ ] Add section from the gallery, reorder by dragging, duplicate, delete, hide/show, hide per device, save as reusable.
- [ ] Every field widget for every section type saves and reloads correctly: text, textarea, rich text, **media upload** (§5), link, select, colour token, repeater (add/remove/reorder items), collection picker, icon picker, number, toggle.
- [ ] The live preview iframe updates instantly while typing, and the desktop/tablet/mobile toggles work.
- [ ] Autosave every 10s, an "Unsaved / Saving… / Saved" indicator, and a warning when leaving with unsaved changes.
- [ ] Undo/redo (50 steps) with keyboard shortcuts.
- [ ] Publish, unpublish, schedule (date-time picker in the site's timezone, shown in IST by default), and preview in a new tab with a signed token.
- [ ] Revisions drawer with restore.
- [ ] Page settings drawer with the SEO tab (meta, OG image **upload**, noindex, canonical, summary).
- [ ] Publishing is blocked while there are validation errors, and the broken field is highlighted.

**CITC rich-text editor** (`CitcEditor`, used in pages, collections and FAQs). Every feature in `docs/07_CONTENT_EDITOR.md` must work:
- [ ] The "/" slash menu with every block, the floating toolbar, the block handle (drag, duplicate, delete, turn into), and markdown shortcuts.
- [ ] Headings H2–H4, lists (bullet, numbered, check), quote, code, callout, accordion, tabs, columns, table (add/remove rows and columns), divider, button, CTA box, TL;DR box, TOC, stats row, icon list.
- [ ] **Image / gallery / video blocks use the upload button or the media library only** (§5). Drag-drop and paste an image file straight into the editor uploads it through the media pipeline.
- [ ] Links: internal page picker or external URL, new tab, nofollow. Text links still take URLs; only *media* stops using URLs.
- [ ] Theme-token colours and highlight only, plus paste cleanup from Word or Google Docs.
- [ ] Word count, reading time, outline panel, fullscreen mode.
- [ ] Content saves as JSON, reloads identically, and renders on the public site exactly like the admin preview.
- [ ] Write Playwright tests covering: create a page, add 3 sections, write rich text with an uploaded image, publish, and verify the live page.

---

## 5. Media fields: upload button everywhere (no URL inputs)

Replace **every** image, video, logo, icon-image and document field that currently takes a URL text input with one shared component, **`<MediaField>`**, in `apps/admin/components/media/`.

**`<MediaField>` behaviour**
- **Empty state:** a drop zone with an **"Upload"** button (opens the file picker) and a **"Choose from Library"** button (opens the media library modal). Accepts drag and drop.
- **Upload:** files go through the existing pipeline (`POST /admin/media/upload` → `uploads/` folder → sharp compression, per `docs/04_MEDIA.md`). A progress bar shows while uploading and a "Processing…" state shows until the media status is READY. Errors (wrong type, too large) appear in plain words with a retry option.
- **Filled state:** a thumbnail preview, the file name, dimensions and size, plus **Replace**, **Edit details** (alt, title, caption, focal point) and **Remove** buttons. For images, alt text is required, and a warning badge shows when it is missing.
- **Props:** `accept` (image | video | svg | document | any), `multiple` (for galleries: reorderable thumbnails), `aspectHint` (e.g. 16:9 for OG, square for favicon), `maxSizeMb`.
- The field stores the **media id** (never a URL string). The API resolves the variants for the public site.
- The media library modal has search, folder filter, type filter, upload inside the modal, single or multiple select, and an Insert button.

**Fields to convert (minimum; search the whole admin for others):**
Settings (logo light/dark, favicon, default OG image), Theme (logo overrides), Header/Footer (logos, badges), section backgrounds (image/video), Hero media and slides, About collage, Gallery, Video section (own video), Image-Text, CTA image, Mega-menu featured image, Popup image, every collection's cover/photo/logo/avatar/icon-image (Services, Industries, Projects + gallery, Posts, Team, Testimonials, Clients, Technologies, Awards, Locations), SEO OG image, User avatar, author photo, editor image/gallery/video blocks, email template logo.

**These remain URL inputs** (they are links, not media): CTA and button links, menu custom URLs, social profile URLs, YouTube/Vimeo embed links in the Video section (offer both "Upload video" and "YouTube/Vimeo link" as tabs), map embed URL, webhook URL, project live URL, redirect from/to.

**Migration of existing data:** write a one-time script, `pnpm media:migrate-urls`. Any existing field holding a URL that points to our own `/uploads/...` is converted to the matching media id. External URLs are downloaded into the media library, after a dry-run report, and replaced by the new media id. Log anything that cannot be converted.

---

## 6. Every table gets an Edit option

Use one shared `<DataTable>` component everywhere, with consistent row actions:
- An **Edit** action (pencil icon + "Edit" label) as the **first** row action, in every table. Clicking the row's main title also opens edit.
- The edit opens the full editor page for content items, or a **side drawer** for small records.
- The other actions sit in a "⋯" menu: View/Preview, Duplicate, Publish/Unpublish (where relevant), Delete or Move to Trash (with a confirmation dialog).
- Actions are permission-aware: hidden or disabled with a tooltip when the user lacks the permission.

| Table | Edit opens |
|---|---|
| Pages, Services, Industries, Projects, Posts, Jobs | full editor page |
| Categories, Tags, FAQs, Testimonials, Clients, Team, Technologies, Pricing, Locations, Awards | editor page or drawer |
| Media Library (list view) | details drawer (alt, title, caption, focal point, folder, replace file) |
| Menus | menu editor |
| Forms | form builder |
| Submissions | drawer: status, notes, assigned to; the original submitted data stays read-only |
| Applications | drawer: status pipeline, notes, rating; resume download |
| Redirects | drawer: from, to, code, active |
| 404 Log | drawer: "Create redirect" prefilled, or mark ignored |
| Newsletter Subscribers | drawer: email, confirmed, unsubscribe |
| Users | drawer (§7) |
| Roles | permission matrix editor |
| Page Templates / Saved Sections | rename and edit content |
| Trash | restore or delete permanently |
| Activity Log | read-only (View details) — the only exception, because audit logs must never be editable |

---

## 7. Users and roles (under Settings)

**Users table**
- Columns: Avatar, Name, Email, Role, Status (active/inactive), 2FA, Last login, and actions.
- Actions: **Edit**, Reset password (sends an email), Reset 2FA, Activate/Deactivate, Delete.
- **Add/Edit user drawer:** name, email, **role** (a single dropdown), avatar (`<MediaField>`), status, and an option to send an invite email or set a password manually.
- **There is no "site access", "assign site" or site column anywhere.**
- Users cannot delete or demote themselves if they are the last Admin.

**Roles & Permissions**
- A matrix of resources × read/write/publish/delete, with system roles locked and custom roles editable.
- Remove the `sites` and `domains` resources from the matrix.

---

## 8. DevOps adjustments

- **One deployment = one website.** Add the `SITE_URL` env var (e.g. `https://citc.in`), used for the seed and for Caddy.
- **Caddyfile:** replace on-demand TLS with explicit hosts: `{$SITE_DOMAIN}, www.{$SITE_DOMAIN}` → web (www redirects to the root domain or the reverse, configurable), and `{$ADMIN_HOST}` → admin. Keep the uploads/private rules exactly as before.
- **Deploying for another domain** means cloning the same code to a new server or folder with its own `.env`, database volume and uploads volume. Document this in the README under "Deploy for another domain".
- Locally it is still Docker Postgres 17 + Redis 7 + Mailpit, with the same code and only `.env` differences.

---

## 9. Acceptance criteria

- [ ] The sidebar matches §3 exactly. There is no System group, no site switcher, and no site-related screen anywhere.
- [ ] Searching the admin codebase for URL text inputs on media fields finds none. Every media field uses `<MediaField>`, and uploaded files land in `uploads/` with compressed variants and the original kept.
- [ ] Every table except the Activity Log has a working Edit action that saves and reflects the change.
- [ ] Users can be created and edited with a single role. There is no site assignment anywhere. The last Admin cannot be removed.
- [ ] The full page builder and editor flow in §4 passes manually and in Playwright.
- [ ] Migrations run cleanly on the existing local database without data loss. The seed is idempotent.
- [ ] `pnpm lint`, `typecheck`, `test`, `build` and `test:e2e` all pass. Both the local dev stack and `pnpm prod:local` work.
- [ ] The admin works at 1280, 1024 and 768 widths, and on mobile for quick edits.

---

## 10. Docs to update after implementing

Update these so the docs match the code: `AGENTS.md` (single-site description, Definition of Done), `00_OVERVIEW.md` (multi-domain decision), `01_ARCHITECTURE.md` (§3 host resolution), `02_DATABASE.md` (User.roleId, no SiteMembership/isSuperAdmin), `03_API.md` (RBAC, removed endpoints, no X-Site-Id), `09_ADMIN_PANEL.md` (new sidebar), `13_DEVOPS.md` (Caddyfile, deploying per domain), `14_BUILD_PLAN.md` (Phase 8), `DECISIONS.md` (add an entry: "2026-11-18 — Admin controls a single website; one deployment per domain").
