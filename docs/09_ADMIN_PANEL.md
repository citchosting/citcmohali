# 09 — Admin Panel (apps/admin)

## 1. Shell
- A login page with 2FA step, plus forgot/reset password screens.
- **Layout:**
  - Collapsible sidebar, grouped as: Dashboard · Content · Collections · Appearance · Marketing · Leads · Settings · System.
  - Top bar: **site switcher**, a global search (Ctrl+K command palette for pages, items, settings and actions), "View site", notifications, user menu, and a light/dark toggle for the admin itself.
- Fully responsive: the admin is usable on a tablet, and on mobile for quick edits and checking leads.
- Shared patterns:
  - Data tables with search, filters, sort, pagination, column visibility, bulk actions and status chips.
  - Forms built with react-hook-form + zod (shared schemas), with an unsaved-changes guard.
  - Toasts, confirmation dialogs for destructive actions, skeleton loaders, and empty states with a call to action.

## 2. Modules

### Dashboard
KPI cards (new leads today/week, applications, published pages/posts, drafts, scheduled items), a leads-over-time chart, the latest submissions, recent activity (audit log), SEO health warnings (missing meta/alt text), storage usage, and quick actions (new page, new post, upload).

### Content
- **Pages:** list (tree view for nested pages), create from blank or template, page builder (06), revisions, duplicate, set as homepage, trash.
- **Page Templates and Saved Sections** libraries.
- **Detail Layouts:** edit the default layout for service, project, post and job detail pages.

### Collections
Each collection has a list and an editor: Services (with sub-services), Industries, Portfolio/Case Studies, Blog Posts (+ Categories, Tags), Team, Testimonials, Clients, FAQs (groups), Technologies, Pricing Plans, Locations, Awards, Jobs.

The common editor layout is: main fields on the left, and a right sidebar with Status/Publish/Schedule, cover image, taxonomy, featured toggle, slug, and an SEO panel. A post editor includes the author, a TL;DR field and reading time.

### Appearance
- **Themes:** presets gallery, my themes, the theme editor with live preview (05), activate, import/export.
- **Header and Topbar:** variant picker with thumbnails, toggles, CTA, sticky/transparent options, logo choice (light/dark), all with live preview.
- **Footer:** variant, columns (assign menus or widgets), newsletter toggle, copyright text, badges.
- **Menus:** a drag-and-drop tree editor for each menu location. Items can be a page, collection item, custom URL or anchor. Each item can have an icon, a badge or a new-tab setting, and a **mega menu builder** (columns, descriptions, featured card).
- **Floating elements and popups:** WhatsApp, call button, back-to-top, lead popup builder (content, form, trigger, frequency, pages to include/exclude).
- **Custom CSS** (per theme, with a code editor).

### Media
The library described in 04 §7.

### Marketing
- **SEO:** global settings, per-page overview table (title/description length indicators, index status), the SEO audit, the robots.txt editor, AI crawler toggles, llms.txt preview, schema/organisation info, social preview defaults.
- **Redirects:** CRUD, CSV import, hit counts, and a 404 log with a "create redirect" button.
- **Newsletter subscribers:** list and CSV export.

### Leads
- **Forms:** form builder (06/11), assign recipients, auto-reply.
- **Submissions inbox:** filter by form, status and date. A detail drawer shows the data, UTM source, page and notes, with a status workflow and CSV export.
- **Job Applications:** grouped by job, with resume download (permission-gated) and status pipeline (New → Shortlisted → Interview → Offered → Rejected).

### Settings (per site)
General (name, tagline, logos, favicon generator from one image), Contact (phones, emails, WhatsApp, hours), Social links, Integrations (GA4, GTM, Meta Pixel, Clarity, captcha keys, chat embed code), Scripts (super admin only), Email/SMTP (with a "send test email" button), Media (quality mode, max dimension, video optimisation toggle), Cookie consent text, Maintenance mode (with a bypass for logged-in admins), Permalinks (base paths), Locales (later).

### System
- **Sites and Domains** (super admin): create a site, **clone a site** (to set up a new domain quickly), add or verify domains, set the primary domain, show DNS instructions.
- **Users:** invite by email, assign a role per site, deactivate, reset 2FA.
- **Roles and Permissions:** a matrix editor. System roles are locked, custom roles are allowed.
- **Audit log:** filterable.
- **Trash:** restore or purge.
- **System health:** DB, Redis, queue status, disk usage of uploads, app version.
- **Backup:** trigger a DB dump on demand and download the latest (super admin).

## 3. Quality bar
- The admin uses its own neutral design system. It is **not** affected by the site theme.
- Every list and editor screen works at a width of 1280 and 768.
- Every action that changes data shows success or error feedback. Optimistic updates are used where it is safe.
- Permissions are reflected in the UI: buttons the user can't use are hidden or disabled, with a tooltip.
