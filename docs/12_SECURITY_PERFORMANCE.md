# 12 — Security, Performance and Accessibility

## Security
- **Headers** (Caddy, plus helmet on the API and Next config on web/admin): HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: SAMEORIGIN`. The admin preview iframe is allowed only from the admin origin, via `frame-ancestors`.
  - A Content-Security-Policy with nonces on the web app. Analytics domains are added automatically when integrations are enabled.
- **Authentication:** argon2id hashing, short-lived JWTs, rotating hashed refresh tokens in httpOnly cookies, optional TOTP 2FA, account lockout, and reset tokens that are single-use and expire after 30 minutes.
- **Authorisation:** a permission guard on every admin route, a site-scope check on every query, and tests that a user from site A cannot read or write site B.
- **Input:** Zod validation for every body, query and param. Prisma only, with no raw SQL built from strings.
- **XSS:** content is stored as editor JSON and rendered as React. `custom-html` and `htmlEmbed` blocks and custom scripts are sanitised with DOMPurify, and only Admin+ can save them (scripts: super admin only). Custom CSS is sanitised.
- **CSRF:** cookie-based endpoints (refresh/logout) require SameSite cookies plus a double-submit token or Origin check.
- **Uploads:** magic-byte detection, an allowlist, size limits, SVG sanitisation, randomised path components, no execution permission on the uploads volume, private folder never public.
- **Rate limiting** with @nestjs/throttler backed by Redis: login, forms and public search.
- **Secrets** come only from env, and `.env` is in `.gitignore`. Secrets stored in the DB (SMTP password, 2FA secret) are encrypted with AES-256-GCM using `APP_ENCRYPTION_KEY`.
- Run `pnpm audit` in CI. Containers run as a non-root user. Postgres and Redis are not exposed publicly in production (internal Docker network only).
- Audit log for every admin change.

## Performance
- Budgets as in 08 §5, enforced with Lighthouse CI on the home, service detail, blog post and contact pages.
- Redis cache for site context and redirect lookups. Next data cache with tags and on-demand revalidation.
- DB indexes on `(siteId, slug, locale)`, `(siteId, status, publishedAt)` and foreign keys. Use `select` to fetch only the needed fields. Listings are paginated.
- Images: pre-generated AVIF/WebP variants, LQIP placeholders, correct `sizes`, priority on the LCP image.
- Fonts are self-hosted via next/font, at most 2 families and 4 weights.
- Caddy serves compressed responses (zstd/gzip), and static assets use immutable caching.

## Accessibility (WCAG 2.1 AA)
- Semantic landmarks, a skip link, one H1 and a logical heading order.
- All interactive components are keyboard-operable with visible focus: menus, mega menu, drawer, accordion, tabs, carousels (with pause controls and no auto-rotation by default), lightbox and modals (focus trap, Esc).
- The theme editor enforces colour contrast (05 §4). Alt text is required on images in the editor and media library.
- Respect `prefers-reduced-motion`. Forms have labels, error messages linked through `aria-describedby`, and `aria-live` success messages.
- axe-core checks run in Playwright tests on the seeded pages.
