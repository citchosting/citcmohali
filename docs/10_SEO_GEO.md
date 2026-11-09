# 10 — SEO + GEO (Generative Engine Optimisation + Local SEO)

## 1. SeoSchema (shared, on every page and item)
```ts
{
  metaTitle?: string,          // fallback: title + site titleTemplate ("%s | CITC – The Hub of IT")
  metaDescription?: string,    // fallback: excerpt or first 155 chars of plain text
  canonical?: string,          // fallback: primary domain + path
  noindex?: boolean, nofollow?: boolean,
  ogTitle?, ogDescription?, ogImageId?,   // fallback: cover image → site default OG
  twitterCard?: "summary_large_image" | "summary",
  focusKeyword?: string,
  schemaType?: "auto" | "none" | custom,  // auto = based on entity type
  customJsonLd?: string,       // validated JSON
  summary?: string             // GEO: 1–3 sentence factual summary
}
```
The admin SEO panel has live length counters (title 50–60, description 120–160), Google and social preview cards, and a checklist score.

## 2. Technical SEO
- Pages are server-rendered with semantic HTML (`header`, `nav`, `main`, `article`, `section`, `aside`, `footer`). There is exactly **one H1** per page.
- Clean, lowercase, hyphenated URLs. Trailing slashes are normalised (no trailing slash). Changing a slug suggests an automatic 301 redirect.
- `generateMetadata` on every route covers title, description, canonical, robots, OG, Twitter, alternates (hreflang, once multilingual) and theme-color.
- **Sitemap:** `/sitemap.xml` is a sitemap index containing pages, services, projects, posts and jobs, with a correct `lastmod`. Noindex and draft content is excluded. It is generated per domain (the primary domain only).
- **robots.txt** is editable per site. Defaults: allow all, disallow `/api`, `/search?`, preview URLs. It includes the sitemap URL. **Non-primary domains and staging get `Disallow: /`** automatically.
- RSS feed for the blog.
- The redirect manager is applied in middleware. Unknown paths are logged to the 404 log.
- Images use descriptive file names (04), required alt text, width/height and modern formats.
- Core Web Vitals budgets as in 08 §5.
- Internal linking: related services, posts and projects blocks, plus breadcrumbs.
- Pagination for listings uses `?page=2` with self-canonical URLs.

## 3. Structured data (JSON-LD, generated automatically)
| Where | Schema |
|---|---|
| All pages | `Organization` (name, legalName "CITC – The Hub of IT Pvt. Ltd.", logo, url, sameAs[social], contactPoint), `WebSite` with `SearchAction` |
| Contact / footer locations | `LocalBusiness` / `ProfessionalService` for each Location (address, geo, openingHours, telephone, hasMap) |
| Inner pages | `BreadcrumbList` |
| Service detail | `Service` (provider, areaServed, serviceType) |
| Blog post | `BlogPosting` / `Article` (author Person with url, datePublished, dateModified, image, publisher) |
| FAQ section / FAQ page | `FAQPage` |
| Job detail | `JobPosting` (validThrough, employmentType, jobLocation / applicantLocationRequirements, baseSalary if set, hiringOrganization) |
| Testimonials | `Review` (only on pages where it is allowed, following Google's review policies) |
| Case study | `CreativeWork` / `Article` |
| Author page | `Person` / `ProfilePage` |

Validate the output in tests against the expected shapes.

## 4. GEO — Generative Engine Optimisation (AI search: ChatGPT, Gemini, Perplexity, Google AI Overviews, Copilot)
- **`/llms.txt`:** auto-generated in the llmstxt.org format. It contains the site name, a short summary, then link sections (Services, Industries, Case Studies, Blog, Company, Contact), each with a one-line description. **`/llms-full.txt`** contains clean markdown of the key pages. Both regenerate on publish.
- **AI crawler control** in the SEO settings: allow or block toggles for GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended, CCBot and Bytespider, written into robots.txt. The default is to allow the search/answer bots.
- **Answer-ready content structure:**
  - A `summary` / TL;DR field and a Key Takeaways block (07) near the top of posts and services.
  - FAQ blocks with FAQPage schema on service pages.
  - Question-style H2s are suggested in the editor's SEO panel.
  - Facts presented as lists and tables (the renderer outputs clean semantic tables).
  - Visible "Last updated" dates, matching `dateModified`.
- **Entity clarity:** a consistent Organization schema with `sameAs` (LinkedIn, Google Business profile, Clutch, etc.), an About page with the company facts (founded year, HQ, team size, certifications), and author bios with credentials (E-E-A-T).
- **Citations:** the editor supports source links and blockquote citations. The renderer outputs `cite` attributes.
- All content is available in server HTML. Nothing important is client-only or behind tabs that need JavaScript (tabs and accordions render all content in the HTML).

## 5. Local / geographic SEO
- A Locations collection supports several offices, each with full NAP (name, address, phone), geo coordinates, hours, map and Google Business profile URL.
- NAP data is rendered consistently in the footer, contact page and schema from that single source.
- Optional location landing pages (e.g. "IT Services in Ahmedabad") built from a page template, with `areaServed`.
- `geo.region` / `geo.placename` meta tags are optional per site.

## 6. Analytics
GA4, GTM, Meta Pixel and Microsoft Clarity are loaded after consent. Form submissions fire a `generate_lead` event. Clicks on CTAs, phone and WhatsApp fire events. UTM parameters are captured into submissions.
