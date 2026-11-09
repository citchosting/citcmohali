# 00 — Project Overview

## Company
**CITC – The Hub of IT Pvt. Ltd.**: an IT services company covering web, app, cloud, cybersecurity, AI/ML, consulting, digital marketing and managed IT.

## Product name
**CITC Sapphire**: website + CMS platform.

## Final decisions (approved)
| Topic | Decision |
|---|---|
| Frontend | Next.js (latest stable, App Router), React, TypeScript, Tailwind CSS v4 |
| Admin | Next.js app (`apps/admin`), client-heavy, shadcn/ui-style components built on Radix |
| API | NestJS (TypeScript) REST API |
| Worker | NestJS standalone app using BullMQ (image processing, emails, scheduled publish, sitemap rebuild) |
| Database | PostgreSQL 17 + Prisma ORM |
| Cache / Queue | Redis 7 |
| Media | **Our own server only**: `UPLOAD_DIR` folder (`./uploads` locally, Docker volume in production), compressed with `sharp`, with the original always kept (see 04_MEDIA) |
| Editor | Our own block editor UI built on TipTap (ProseMirror) |
| Multi-domain | One installation, one admin, many Sites. The domain is resolved to a Site by the host header |
| Languages | English at launch. The data model is i18n-ready (`locale` field), and multilingual support is a later phase |
| SEO/GEO | Both meanings: Generative Engine Optimisation (AI search) and local/geographic SEO |
| Hosting | Linux VPS with Docker Compose, plus Caddy as reverse proxy for automatic HTTPS on all domains |
| Local DB | PostgreSQL in Docker (same image and version as production) |
| Package manager | pnpm workspaces + Turborepo |

## Glossary
- **Site**: one website (brand/domain group) with its own theme, settings and content.
- **Domain**: a hostname (e.g. `citc.in`, `www.citc.in`) attached to a Site.
- **Theme**: a set of design tokens (colours, fonts, radius, etc.). A Site has one active theme.
- **Page**: a URL on the public site, made of an ordered list of **Sections**.
- **Section**: a reusable block type (Hero, Services Grid, …) with a typed `content` and `settings` schema.
- **Collection**: structured content types (Services, Posts, Jobs, …) that sections and detail pages read from.
- **Block**: a unit inside the rich-text editor (paragraph, image, callout, …).

## Out of scope for v1 (can be added later)
Client portal, payments, CRM sync, live chat backend (only an embed slot is provided), and multilingual UI (the data model is ready for it).
