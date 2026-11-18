# Decisions Log

Format: `YYYY-MM-DD — Decision — Reason`

- 2026-11-10 — Media is stored on our own server in `UPLOAD_DIR` (no S3). The original is always kept, and optimised WebP/AVIF variants are generated with sharp. The default mode is "visually-lossless". — Client requirement: own server, organised, no quality loss.
- 2026-11-10 — One installation with many Sites, managed by one admin. Domains are resolved by host header, and Caddy provides on-demand TLS. — The platform will be deployed on many domains, each with its own theme and content.
- 2026-11-10 — PostgreSQL 17 in Docker both locally and in production, with Prisma migrations only. — Avoids differences between environments.
- 2026-11-10 — English at launch. The data model has `locale` fields so it is i18n-ready. — Future multilingual support without schema rewrites.
- 2026-11-10 — Local Docker Compose maps Postgres to host port 5433:5432 and DATABASE_URL in .env uses 5433. — Prevents collisions with any pre-existing native PostgreSQL service on host port 5432, while production keeps internal 5432.

- 2026-11-10 — Multi-site cloner deeply copies site settings, menus, and content (pages, services, projects, posts, FAQs, forms) and attaches a new primary domain and chosen theme preset in one atomic flow. — Enables creating and deploying dedicated localized or branded sites without manual re-entry or code modifications.
- 2026-11-10 — SuperAdmin accounts automatically inherit site-switching privileges across all created/cloned sites in the system. — Guarantees super administrators can instantly manage and preview any new site without requiring manual membership provisioning.
- 2026-11-10 — Caddy on-demand TLS ask endpoint (`/internal/tls-ask?domain=...`) queries the `Domain` table directly and returns HTTP 200 for mapped hosts and 404 for unmapped hosts. — Implements Caddy's dynamic SSL issuance securely without maintaining static configuration files.
- 2026-11-11 — Production Docker deployment uses Next.js standalone output and multi-stage Alpine images running under non-root users (`node` / `nextjs`). — Minimizes Docker image size, improves security posture, and isolates containers cleanly.
- 2026-11-11 — Automated backup service uses `pg_dump -Fc` with 14 daily and 8 weekly retention windows, alongside compressed uploads archiving and clean restoration scripts. — Prevents data loss with predictable point-in-time recovery and zero external storage dependencies.
- 2026-11-11 — Audit advisory justification: Zod is maintained at stable v3 (`^3.25.56`) because v4 is an experimental unreleased branch; payload length limits enforced in Express mitigate large collection expansion. Multer is locked at latest 2.5.0. Eslint/minimatch advisories are confined to build-time devDependencies and not bundled in production runtime.
- 2026-11-18 — Architectural shift from multi-site admin to single-website admin deployment model (Admin Update v2) — Each deployment serves one website / domain with dedicated database and admin panel. Eliminates tenant isolation bugs, removes site-switcher confusion, replaces on-demand TLS with explicit domain directives in Caddy, introduces User.roleId with last-admin protection, and standardizes MediaField asset picker and prominent Edit table actions. Deploying for another domain is simply a fresh independent deployment instance.
