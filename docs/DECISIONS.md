# Decisions Log

Format: `YYYY-MM-DD — Decision — Reason`

- 2026-11-10 — Media is stored on our own server in `UPLOAD_DIR` (no S3). The original is always kept, and optimised WebP/AVIF variants are generated with sharp. The default mode is "visually-lossless". — Client requirement: own server, organised, no quality loss.
- 2026-11-10 — One installation with many Sites, managed by one admin. Domains are resolved by host header, and Caddy provides on-demand TLS. — The platform will be deployed on many domains, each with its own theme and content.
- 2026-11-10 — PostgreSQL 17 in Docker both locally and in production, with Prisma migrations only. — Avoids differences between environments.
- 2026-11-10 — English at launch. The data model has `locale` fields so it is i18n-ready. — Future multilingual support without schema rewrites.
- 2026-11-10 — Local Docker Compose maps Postgres to host port 5433:5432 and DATABASE_URL in .env uses 5433. — Prevents collisions with any pre-existing native PostgreSQL service on host port 5432, while production keeps internal 5432.
