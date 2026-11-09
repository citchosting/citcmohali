# 02 — Database (PostgreSQL + Prisma)

The schema lives in `packages/db/prisma/schema.prisma`. The outline below is the source of truth. Add indexes and relations as needed, but don't remove fields without logging the change in DECISIONS.md.

## Conventions
- IDs are `String @id @default(cuid())`.
- Every model has `createdAt` and `updatedAt`. Content models also have `createdById` and `updatedById`.
- **Every site-owned model has `siteId` plus an index on it.** Uniqueness is per site, e.g. `@@unique([siteId, slug, locale])`.
- `locale String @default("en")` on translatable content (i18n-ready).
- Soft delete: content models have `deletedAt DateTime?`, and a Trash screen in the admin restores or purges items.
- Every publishable model shares `status ContentStatus` (DRAFT | SCHEDULED | PUBLISHED | ARCHIVED), `publishedAt` and `scheduledAt`.
- `seo Json?` holds the shared SeoSchema from `packages/shared` (see 10_SEO_GEO).
- `sortOrder Int @default(0)` wherever the admin can reorder items.

## Schema outline

```prisma
enum ContentStatus { DRAFT SCHEDULED PUBLISHED ARCHIVED }
enum MediaKind     { IMAGE VIDEO DOCUMENT AUDIO SVG OTHER }
enum MediaStatus   { PROCESSING READY FAILED }

model Site {
  id            String   @id @default(cuid())
  key           String   @unique          // short slug used in upload paths, e.g. "citc-main"
  name          String
  defaultLocale String   @default("en")
  locales       String[] @default(["en"])
  activeThemeId String?
  maintenance   Boolean  @default(false)
  domains       Domain[]
  settings      SiteSetting?
  // relations to all content...
}

model Domain {
  id         String  @id @default(cuid())
  siteId     String
  host       String  @unique              // "citc.in", "www.citc.in", "localhost"
  isPrimary  Boolean @default(false)
  redirectToPrimary Boolean @default(true)
  verified   Boolean @default(false)       // used by Caddy on-demand TLS "ask" endpoint
}

model SiteSetting {           // 1:1 with Site; JSON blocks validated by Zod in packages/shared
  siteId     String @id
  general    Json   // name, tagline, logoLight/Dark mediaId, faviconId, ogDefaultId
  contact    Json   // phones[], emails[], whatsapp, addresses(locationIds), hours
  social     Json   // [{platform, url}]
  header     Json   // topbar config, navbar variant, sticky, transparentOnHero, cta
  footer     Json   // variant, columns[], newsletter, bottom links, copyright
  floating   Json   // whatsapp/call buttons, backToTop, popup config
  integrations Json // ga4, gtm, metaPixel, clarity, recaptcha/turnstile keys(public), chatEmbed
  scripts    Json   // headHtml, bodyStartHtml, bodyEndHtml (super admin only)
  seo        Json   // titleTemplate, defaultDescription, robotsTxt, aiCrawlers, org schema info
  mail       Json   // smtp override (encrypted secret), fromName, fromEmail
  media      Json   // qualityMode, maxDimension, keepOriginal (see 04_MEDIA)
  cookie     Json
}

model Theme {
  id        String  @id @default(cuid())
  siteId    String?                 // null = global preset available to all sites
  name      String
  slug      String
  isPreset  Boolean @default(false)
  tokens    Json                    // ThemeTokens (see 05_THEME_ENGINE)
  customCss String?
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String
  passwordHash String
  avatarId     String?
  isSuperAdmin Boolean  @default(false)
  isActive     Boolean  @default(true)
  twoFactorSecret String?            // encrypted
  twoFactorEnabled Boolean @default(false)
  lastLoginAt  DateTime?
  memberships  SiteMembership[]
  authorProfile Json?                // bio, title, social links — for E-E-A-T author pages
}

model Role {
  id          String   @id @default(cuid())
  name        String   @unique       // Admin, Editor, Author, SEO Manager, HR
  permissions String[]               // e.g. ["pages.read","pages.write","pages.publish", ...]
  isSystem    Boolean  @default(false)
}

model SiteMembership { userId String; siteId String; roleId String; @@id([userId, siteId]) }

model RefreshToken { id String @id; userId String; tokenHash String; expiresAt DateTime; revokedAt DateTime?; userAgent String?; ip String? }
model PasswordReset { id String @id; userId String; tokenHash String; expiresAt DateTime; usedAt DateTime? }

model Page {
  id          String   @id @default(cuid())
  siteId      String
  locale      String   @default("en")
  title       String
  slug        String                 // "" or "home" = homepage; nested like "services/web-development" allowed
  isHomepage  Boolean  @default(false)
  template    String   @default("default")   // default | landing (no header/footer) | legal
  sections    Json                   // SectionInstance[] (see 06) — published version
  draft       Json?                  // SectionInstance[] working copy
  status      ContentStatus @default(DRAFT)
  publishedAt DateTime?
  scheduledAt DateTime?
  seo         Json?
  revisions   PageRevision[]
  @@unique([siteId, slug, locale])
}

model PageRevision { id String @id; pageId String; snapshot Json; note String?; createdById String; createdAt DateTime @default(now()) }

model PageTemplate { id String @id; siteId String?; name String; sections Json; thumbnailId String? }   // reusable page layouts
model SavedSection { id String @id; siteId String?; name String; section Json }                       // reusable single sections

// ---------- Collections (all: siteId, locale, slug, status, publishedAt, scheduledAt, seo, sortOrder, deletedAt) ----------
model Service      { title, slug, icon String?, excerpt, body Json /*editor doc*/, coverId, features Json, faqIds String[], parentId String? /*sub-services*/, industryIds String[] }
model Industry     { title, slug, icon, excerpt, body Json, coverId }
model Project      { title, slug, client String?, industryId?, serviceIds String[], technologyIds String[], excerpt, challenge Json, solution Json, results Json, metrics Json /*[{label,value}]*/, gallery String[] /*mediaIds*/, coverId, projectUrl String?, featured Boolean }
model Post         { title, slug, excerpt, body Json, coverId, authorId, categoryIds String[], tagIds String[], readingTime Int, featured Boolean, tldr String? }
model Category     { name, slug, description }
model Tag          { name, slug }
model TeamMember   { name, slug, designation, bio Json?, photoId, socials Json, department String?, showOnAbout Boolean }
model Testimonial  { name, designation, company, avatarId?, quote String, rating Int?, videoUrl String?, projectId String? }
model Client       { name, logoId, url String?, featured Boolean }
model Faq          { question, answer Json, group String? }
model Technology   { name, slug, logoId, category String /*frontend, backend, cloud...*/ }
model PricingPlan  { name, price String, period String?, features Json, highlighted Boolean, ctaLabel, ctaUrl }
model Location     { name, address Json /*street, city, state, postalCode, country*/, phone, email, mapEmbedUrl?, lat Float?, lng Float?, hours Json, isHeadOffice Boolean, gbpUrl String? }
model Job          { title, slug, department, location String, type String /*full-time…*/, experience String, salary String?, body Json, applyFormId?, validThrough DateTime?, isRemote Boolean }
model Award        { title, issuer, year Int, logoId? }

// ---------- Navigation ----------
model Menu     { id String @id; siteId String; key String /*topbar|header|footer-1..4|mobile|legal*/; name String; items Json /*MenuItem tree*/; @@unique([siteId, key]) }
// MenuItem: { id, label, type: page|url|service|post|anchor, refId?, url?, target, icon?, badge?, mega?: {columns, featuredMediaId, description}, children: MenuItem[] }

// ---------- Media ----------
model MediaFolder { id String @id; siteId String; name String; parentId String? }
model Media {
  id          String @id @default(cuid())
  siteId      String
  folderId    String?
  kind        MediaKind
  status      MediaStatus @default(PROCESSING)
  originalName String
  fileName    String         // sanitized slug name
  storagePath String         // relative to UPLOAD_DIR, e.g. "sites/citc-main/images/2026/11/hero-banner-k3f9a2/"
  mimeType    String
  sizeBytes   Int            // original size
  optimizedBytes Int?
  width       Int?
  height      Int?
  durationSec Float?
  sha256      String         // dedupe per site
  variants    Json?          // [{format, width, height, path, bytes}]
  blurDataUrl String?        // tiny LQIP placeholder
  dominantColor String?
  focalX      Float @default(0.5)
  focalY      Float @default(0.5)
  alt         String?
  title       String?
  caption     String?
  isPrivate   Boolean @default(false)    // resumes etc. -> uploads/private, never public URL
  uploadedById String
  @@index([siteId, sha256])
}
model MediaUsage { mediaId String; entityType String; entityId String; field String; @@id([mediaId, entityType, entityId, field]) }

// ---------- Forms ----------
model Form { id String @id; siteId String; name String; key String; fields Json /*FormField[]*/; settings Json /*recipients, autoReply, successMessage, redirectUrl, captcha*/; @@unique([siteId, key]) }
model FormSubmission { id String @id; siteId String; formId String; data Json; files String[] /*private mediaIds*/; status String @default("NEW") /*NEW CONTACTED QUALIFIED CLOSED SPAM*/; notes Json?; ip String?; userAgent String?; sourceUrl String?; utm Json?; createdAt DateTime @default(now()) }
model JobApplication { id String @id; siteId String; jobId String; name String; email String; phone String?; resumeMediaId String; coverLetter String?; data Json?; status String @default("NEW"); createdAt DateTime @default(now()) }
model NewsletterSubscriber { id String @id; siteId String; email String; confirmed Boolean @default(false); @@unique([siteId, email]) }

// ---------- SEO / Ops ----------
model Redirect     { id String @id; siteId String; from String; to String; code Int @default(301); hits Int @default(0); isActive Boolean @default(true); @@unique([siteId, from]) }
model NotFoundLog  { id String @id; siteId String; path String; referrer String?; hits Int @default(1); lastSeenAt DateTime; @@unique([siteId, path]) }
model AuditLog     { id String @id; siteId String?; userId String?; action String; entityType String; entityId String?; diff Json?; ip String?; createdAt DateTime @default(now()) }
```

## Seed (`packages/db/prisma/seed.ts`)
- Create system roles with their permission sets (see 03_API §RBAC).
- Create a super admin from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
- Create 6 global theme presets (see 05).
- Create Site **"CITC Main"** (`key: citc-main`) with domains `localhost` and `site1.localhost`, and Site **"CITC Demo 2"** with `site2.localhost`, which uses a different theme. This proves multi-site works.
- Add realistic demo content for CITC: home page with about 12 sections, About, Services (8), Industries (6), 6 projects, 6 posts, team, testimonials, clients, FAQs, 3 jobs, contact page, legal pages, menus, a contact form and a quote form.
- The seed must be **idempotent** (upserts), so it can be re-run safely.
