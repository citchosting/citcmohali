# 03 — API (NestJS)

## 1. Structure
```
apps/api/src/
  main.ts                 # HTTP server
  worker.ts               # BullMQ worker process (same codebase, different entry)
  common/                 # guards, interceptors, filters, decorators, zod pipe, site-scope helper
  modules/
    auth/ users/ roles/ sites/ domains/ settings/ themes/
    pages/ templates/ sections/ collections/ (one module per collection or a generic factory)
    menus/ media/ forms/ submissions/ careers/ newsletter/
    seo/ redirects/ sitemap/ audit/ dashboard/ public/ revalidate/ health/
```

## 2. Response and error format
- Success: `{ data, meta? }`. `meta` holds pagination: `{ page, pageSize, total }`.
- Error: `{ error: { code: "VALIDATION_ERROR", message, details? } }` with the correct HTTP status.
- List endpoints support `?page&pageSize&search&status&sort=field:asc&locale`.

## 3. Auth
- `POST /admin/auth/login` takes `{email, password, totp?}`. It returns an access JWT (15 min) in the body and sets the refresh token as an **httpOnly, Secure, SameSite=Lax cookie** (30 days, rotated on every use, and stored hashed).
- `POST /admin/auth/refresh`, `POST /admin/auth/logout`, `POST /admin/auth/forgot`, `POST /admin/auth/reset`
- `POST /admin/auth/2fa/setup | verify | disable` (TOTP).
- Passwords are hashed with argon2id. Logins are rate-limited (5 per minute per IP+email), and the account locks for 15 minutes after 10 failures.
- The admin app calls the API through its own `/api/*` rewrite, so cookies stay same-origin and CORS is not needed for the admin.
- The current site comes from the `X-Site-Id` header. Middleware checks the user's `SiteMembership` for it, or super admin status.

## 4. RBAC
Permissions are strings in the form `resource.action`, where action is `read | write | publish | delete`.

Resources: `pages, templates, services, industries, projects, posts, categories, team, testimonials, clients, faqs, technologies, pricing, locations, jobs, applications, menus, media, forms, submissions, themes, settings, seo, redirects, users, roles, sites, audit, newsletter`.

| Role | Permissions |
|---|---|
| Super Admin | everything + sites/domains + scripts |
| Admin | everything within assigned sites except sites, domains and super-admin-only scripts |
| Editor | read/write/publish all content, menus, media |
| Author | read/write own posts, upload media, cannot publish |
| SEO Manager | read all, write `seo` fields, redirects, settings.seo |
| HR | jobs, applications |

Use a decorator `@Permissions('pages.publish')` with a guard. Hide UI the user can't access in the admin, **and** enforce the same permissions in the API.

## 5. Admin endpoints (all prefixed `/admin`)
Standard CRUD for every collection: `GET /x`, `GET /x/:id`, `POST /x`, `PATCH /x/:id`, `DELETE /x/:id` (soft delete), `POST /x/:id/restore`, `POST /x/:id/publish`, `POST /x/:id/unpublish`, `POST /x/:id/duplicate`, `PATCH /x/reorder` (takes `[{id, sortOrder}]`).

Extra endpoints:
- Pages: `GET /pages/:id/revisions`, `POST /pages/:id/revisions/:revId/restore`, `POST /pages/:id/preview-token`, `PUT /pages/:id/draft` (autosave every 10s)
- Themes: `POST /themes/:id/activate`, `POST /themes/import`, `GET /themes/:id/export`
- Media: `POST /media/upload` (multipart, multiple files, chunk-safe up to `MAX_UPLOAD_MB`), `PATCH /media/:id` (alt, title, focal point, folder), `POST /media/:id/regenerate`, `GET /media/:id/usage`, folder CRUD, `GET /media/private/:id` (authenticated stream for resumes)
- Settings: `GET/PATCH /settings/:group`
- Sites: CRUD, `POST /sites/:id/domains`, `POST /sites/:id/clone` (copies theme, settings, menus, pages and optionally content)
- Submissions: list/filter, `PATCH status/notes`, `GET /submissions/export.csv`
- Dashboard: `GET /dashboard/summary`
- SEO: `GET /seo/audit` (missing meta, missing alt text, duplicate titles, broken internal links)
- Audit: `GET /audit`

Every write operation creates an `AuditLog` entry, and every publish or update triggers a revalidation job (tags as in 01 §4).

## 6. Public endpoints (prefix `/public`)
These are called by `apps/web` server-side with the header `Authorization: Bearer PUBLIC_API_TOKEN` and `X-Site-Host`:
- `GET /public/site-context`: site, theme tokens, settings (secrets stripped), menus, locations
- `GET /public/pages/by-slug?slug=`: published sections, with referenced collection data **already resolved** (e.g. a Services Grid section receives its service items), plus SEO
- `GET /public/:collection` and `GET /public/:collection/:slug`
- `GET /public/search?q=`: Postgres full-text search across pages, services, posts and projects
- `GET /public/redirect?path=`: used by web middleware (cached)
- `POST /public/404-log`
- `GET /public/sitemap-data` and `GET /public/llms-data`

Browser-facing public endpoints have no token, but are rate-limited and protected by captcha:
- `POST /public/forms/:key/submit`
- `POST /public/careers/:jobSlug/apply` (multipart resume)
- `POST /public/newsletter/subscribe`

Caddy routing: `/api/public/forms/*`, `/api/public/careers/*` and `/api/public/newsletter/*` on site domains are proxied to the API. Everything else under `/public/*` is internal-only.

## 7. Health
`GET /health` checks the DB, Redis and that the upload dir is writable. It is used by Docker healthchecks.

## 8. Jobs (BullMQ queues)
| Queue | Job | Notes |
|---|---|---|
| `media` | `process-image`, `process-video` (optional), `regenerate` | see 04 |
| `mail` | `send` | templated emails (lead notification, auto-reply, password reset) |
| `publish` | `scheduled-publish` | repeatable every minute: publishes items with `scheduledAt <= now` |
| `revalidate` | `revalidate-tags` | calls web `/api/revalidate` |
| `maintenance` | `cleanup-tokens`, `purge-trash` (30 days), `orphan-media-report` | daily |
