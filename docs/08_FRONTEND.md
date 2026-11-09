# 08 — Public Website (apps/web)

## 1. Routes (App Router)
```
app/
  layout.tsx                      # loads site-context, injects theme CSS, fonts, analytics, schema Organization
  page.tsx                        # homepage (Page where isHomepage)
  [...slug]/page.tsx              # any CMS page (incl. nested) – falls through to 404
  services/page.tsx               # if no CMS page "services" exists → default listing
  services/[slug]/page.tsx
  industries/[slug]/page.tsx
  portfolio/page.tsx, portfolio/[slug]/page.tsx
  blog/page.tsx, blog/[slug]/page.tsx, blog/category/[slug], blog/tag/[slug], blog/author/[slug]
  careers/page.tsx, careers/[slug]/page.tsx
  search/page.tsx
  sitemap.xml/route.ts, robots.txt/route.ts, llms.txt/route.ts, llms-full.txt/route.ts
  feed.xml/route.ts               # RSS for blog
  manifest.webmanifest/route.ts   # from site settings
  api/revalidate/route.ts         # secret-protected
  not-found.tsx, error.tsx, maintenance (rendered when site.maintenance && !admin preview)
middleware.ts                     # host → site, redirects table, trailing slash normalization, preview
```
The base path names (services, portfolio, blog, careers) are configurable per site in the settings (e.g. "work" instead of "portfolio"), and are applied through rewrites.

## 2. Global layout components (all config-driven from SiteSetting)
- **Topbar:** left: phone/email/address items. Centre: an announcement or rotating ticker (dismissible, remembered in a cookie). Right: social icons, language switcher (later), small CTA. Every item can be toggled. Hidden on mobile by default (configurable), or collapsed into a single line.
- **Header / Navbar:**
  - Variants: `classic` (logo left, menu right), `centered`, `split` (menu on both sides of the logo), `minimal`.
  - Options: sticky with shrink-on-scroll, transparent over the hero (switches to solid on scroll), CTA button(s), search icon (overlay search), dark-mode toggle.
  - **Mega menu:** multi-column layout with icons, descriptions and a featured image/card. Opens on hover with intent delay and on click/keyboard (fully accessible: `aria-expanded`, Esc to close, focus trap).
  - **Mobile:** a hamburger at ≤1024px opens an off-canvas drawer with accordion submenus, CTA, contact info and social icons. It locks body scroll and has a focus trap.
- **Footer:**
  - Variants: `columns-4`, `columns-5`, `centered`, `big-cta` (a CTA band above the columns).
  - Widgets: about + logo, menu columns, contact (locations), newsletter, social, certifications/badges.
  - Bottom bar: copyright with `{year}` and `{siteName}` placeholders, plus legal menu links.
- **Floating:** WhatsApp button (with a prefilled message), call button (mobile), back-to-top, cookie consent (essential, analytics and marketing categories; scripts load only after consent), lead popup (triggered by time, scroll % or exit intent; frequency capped), chat embed slot.
- **Breadcrumbs** on all inner pages, with BreadcrumbList schema.
- Skip-to-content link, a visible focus ring, and `prefers-reduced-motion` support everywhere.

## 3. Default pages content (seeded, all editable)
Home · About · Services (listing + 8 details) · Industries · Portfolio (filters) · Case-study detail · Technologies · Blog (listing, category, tag, author, detail with TOC, share, related, author box) · Careers (listing with filters for department/location/type + detail with apply form) · Contact · Get a Quote (multi-step form) · FAQ · Testimonials · Clients · Pricing · Privacy · Terms · Cookie Policy · Refund Policy · Search · Thank-you · 404 · Maintenance.

## 4. Responsive system
- Breakpoints (Tailwind): `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`, plus a custom `3xl 1920`.
- **Large screens:** content is constrained by `--container-max` (default 1280) or `--container-wide` (1536) for wide sections. Full-bleed backgrounds still span the whole width. Fluid typography is capped with `clamp()`, so text never becomes giant on 2560px+ screens. Grids can add columns at 3xl (e.g. 4 → 5 portfolio columns).
- **Mobile:** single column, tap targets ≥ 44px, no horizontal scroll (tables scroll inside their own container), sticky bottom CTA bar optional, reduced animations.
- Images use `sizes` attributes that match the layout of each section variant.
- **Playwright visual tests** take screenshots of every seeded page at 360, 768, 1024, 1440 and 1920 widths, and assert there is no horizontal overflow (`document.documentElement.scrollWidth <= innerWidth`).

## 5. Performance rules
- Server components by default. Client components only for interactive parts (menus, sliders, forms, accordions).
- No layout shift: reserve space for images, fonts with `display: swap` and size-adjust, a fixed header height.
- Third-party scripts (analytics, pixels, chat) load after consent with `next/script` `lazyOnload`.
- Embla carousels and lightboxes are loaded with dynamic import.
- Budgets: JS per route < 150 KB gzipped, LCP < 2.5s, CLS < 0.05, INP < 200ms on a mid-range mobile device.
