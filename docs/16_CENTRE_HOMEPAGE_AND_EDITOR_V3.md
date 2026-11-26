# 16 — Centre Website (Menu + Homepage) and Page/Rich-Text Editor v3

> **Priority:** this document overrides earlier docs (AGENTS.md, 01–15) wherever they conflict.
> It builds on top of `15_ADMIN_UPDATE_V2.md` (single-website admin, `<MediaField>` uploads, `<DataTable>` Edit action). Keep all of that.
> **Part A** covers the CITC Sapphire centre website: menu, homepage, the single counselling form, and the admin controls for all of it.
> **Part B** covers rebuilding the page builder and our own rich-text editor so they work reliably.

---

# PART A — CITC Sapphire Centre Website

## A1. Concept: every deployment is one centre

Each deployment is one **CITC Sapphire centre** (e.g. "CITC Sapphire Ahmedabad"). The menu order and homepage section order below are the **standard for every centre**. All of it is controlled from the admin. Nothing is hard-coded.

**`[Centre name]` placeholder.** Any text field anywhere (section content, rich text, SEO fields, menu labels, form text) can contain these variables, which are replaced when the page renders:

| Variable | Value comes from |
|---|---|
| `{{centre.name}}` | Centre Profile → Centre name (e.g. "Ahmedabad") |
| `{{centre.fullName}}` | "CITC {{centre.name}}" |
| `{{centre.city}}`, `{{centre.area}}` | Centre Profile |
| `{{centre.phone}}`, `{{centre.whatsapp}}`, `{{centre.hours}}` | Centre Profile |
| `{{centre.nextBatchDate}}`, `{{centre.feesFrom}}`, `{{centre.trainerCount}}`, `{{centre.googleRating}}` | computed (A3) |

The rich-text editor and all text inputs have an **"Insert variable"** button (B3). Unknown variables are shown in the admin preview with a red underline, and on the public site they render as empty text. The renderer and section components resolve variables server-side through one shared function, `resolveVariables(text, centreContext)`, in `packages/shared`.

## A2. New admin item: Centre Profile (top-level, right after Overview)

Updated sidebar (doc 15 §3, extended):
```
Overview
Centre Profile              ← NEW (single form, tabs below)
Pages
Collections                 ← reorganised, see A4
Appearance
Marketing
Leads
HR
Settings                    ← + "Modules" (A4)
```

**Centre Profile tabs.** All image fields are `<MediaField>` uploads.
1. **Identity:** centre name, full display name (defaults to "CITC {{centre.name}}"), city, area/locality, short description (1–2 sentences, used for AI answers and meta), logo override (optional), year opened.
2. **Location:** full address (street, area, city, state, PIN), Google Maps embed URL, latitude/longitude, Google Business profile URL, "How to reach" (rich text, basic profile: nearest metro or bus stop, landmark, parking), entrance photo, lab/classroom photos (multiple).
3. **Contact and hours:** phone(s), WhatsApp number with a prefilled message template, email, opening hours per weekday (with closed days and a holiday note), lead response promise (e.g. "We call back within 2 working hours").
4. **Run by:** centre head or franchise owner. Name, photo, designation, short bio, LinkedIn. Can link to an existing Team member.
5. **Google rating:** rating (e.g. 4.8), review count, "as of" date, Google review link. Entered manually. Optional later: Google Places API sync, with the attribution Google requires.
6. **Nearby CITC centres:** a repeater of name, city, URL and distance text. Shown in the footer.
7. **At-a-glance overrides:** every computed fact in A3 can be overridden or hidden here.

Store this as `SiteSetting.centre` (Json, validated by a Zod `CentreProfileSchema` in `packages/shared`), using a Prisma migration. Saving it revalidates the tag `site:<id>`, because the profile is used site-wide.

## A3. Computed centre facts (with manual override)
| Fact | Computed from |
|---|---|
| `nextBatchDate` | earliest upcoming published Batch |
| `feesFrom` | lowest `feeFrom` among published Courses (formatted "₹12,000") |
| `trainerCount` | published Team members with `kind = TRAINER` |
| `googleRating` / `reviewCount` | Centre Profile |
| `coursesCount`, `placedStudentsCount` | Courses / latest PlacementStat |

The computation lives in the API (`CentreContextService`), is cached in Redis, and the cache is cleared whenever Courses, Batches, Team, Placement stats or the Centre Profile change.

## A4. Collections: new and extended (aligned with the current build)

**Settings → Modules** has an on/off switch for each collection. A disabled module is hidden from the sidebar, its public routes return 404, and it is removed from the sitemap. Its data is kept. Defaults for a centre:

| Enabled by default | Disabled by default (still available) |
|---|---|
| Subjects, Courses, Batches, Trainers & Team, Placements (Stats, Student Stories, Hiring Partners), Reviews, Events & Workshops, Gallery, Blog, FAQs, Digital Services, Locations | Industries, Portfolio, Technologies, Pricing Plans, Awards |

New sidebar **Collections** grouping:
```
Collections
  Academics:   Subjects · Courses · Batches
  People:      Trainers & Team
  Proof:       Placement Stats · Student Stories · Hiring Partners · Reviews
  Engage:      Events & Workshops · Gallery · Blog Posts · Blog Categories · Blog Tags · FAQs
  Business:    Digital Services · Business Testimonials
  Other:       Locations · (disabled modules appear here when enabled)
  Media Library
```

### New and changed models (Prisma migrations, no data loss)
All models have `siteId`, `status`, `publishedAt`, `sortOrder`, `seo`, `deletedAt` and `isSample` as in doc 02 conventions.

```prisma
model Subject  { title, slug, icon String?, imageId?, description Json?, color token String? }   // e.g. "Programming", "Design", "Data & AI"
model Course {
  title, slug, subjectId, isPopular Boolean, coverId, shortAnswer String,   // 1–2 sentence "what you learn & get"
  duration String,           // "3 months"
  durationHours Int?, mode String /* classroom | online | hybrid */,
  feeFrom Int,               // in INR (rupees), shown as "From ₹12,000"
  feeNote String?,           // "EMI available"
  level String?,             // beginner/intermediate/advanced
  syllabus Json,             // [{module, topics[]}]
  outcomes Json,             // ["Build 3 real projects", ...]
  tools Json?,               // tools/technologies taught
  aiIncluded Boolean @default(true),   // "AI in every course" proof point
  certificate String?,
  trainerIds String[], faqIds String[], body Json?
}
model Batch {
  courseId, startDate DateTime, endDate DateTime?, timing String /* "Mon–Fri 7–9 PM" */,
  mode String, seatsTotal Int, seatsLeft Int, status /* OPEN | FILLING_FAST | FULL | CLOSED */, isWeekend Boolean
}
model Event {                // events AND free workshops
  title, slug, type /* WORKSHOP | SEMINAR | HACKATHON | EVENT */, isFree Boolean,
  startAt DateTime, endAt DateTime?, venue String?, mode String, seatsTotal Int?, seatsLeft Int?,
  coverId, body Json, courseId String?
}
model PlacementStat { label String, value String /* "312" */, suffix String? /* "+" */, asOfDate DateTime, note String? /* "students placed since 2023" */, sourceNote String? }
model StudentStory {
  name, photoId, courseId, batchLabel String?, companyName String?, companyLogoId String?,
  role String?, packageText String? /* optional, only with consent */, quote String,
  story Json?, videoUrl String?, placedOn DateTime?, consentGiven Boolean /* must be true to publish */
}
model HiringPartner { name, logoId, url String? }          // can migrate from existing Client model
model Review {
  source /* GOOGLE | JUSTDIAL | OTHER */, authorName, authorPhotoId String?, rating Int,
  text String, reviewDate DateTime, reviewUrl String?, featured Boolean
}
model GalleryAlbum { title, slug, coverId, items Json /* [{mediaId, caption}] */, takenOn DateTime? }
```

Extended models:
- **TeamMember:** add `kind` (`TRAINER | CENTRE_HEAD | STAFF`), `experienceYears Int?`, `specialisations String[]`, `courseIds String[]`, `companiesWorkedAt String[]`, `linkedinUrl`. The sidebar item "Trainers & Team" has tabs that filter by kind. Trainers get a public detail page.
- **FAQ:** add `scope` (`CENTRE | GENERAL`) and `courseId?`. The FAQ list shows a counter, e.g. "Homepage FAQs: 6 centre / 4 general". It warns when fewer than half are centre-specific.
- **Service:** reused as **Digital Services** (the label changes in the UI only; the model is unchanged).
- **Testimonial:** kept as **Business Testimonials** (corporate training clients).
- **Client:** offer a one-time "Copy to Hiring Partners" action.

**Sample data rule.** Seeded demo items have `isSample = true`.
- The admin shows a yellow banner on any list or section that still contains sample items: "Sample content — replace before launch".
- When the env var `SHOW_SAMPLE_CONTENT=false` (the production default), the public site hides sample items, so fake numbers, reviews or stories are never shown on a live site.
- **Never seed fabricated Google reviews or placement figures as real data.** Sections with no real items hide themselves automatically (A6).

## A5. Header and menu (left to right)

**Topbar** (thin bar above the menu): address (short form, links to the map), today's hours (e.g. "Open today 9 AM–8 PM", from the hours table), a **Call** link (`tel:`) and a **WhatsApp** link (`wa.me` with the prefilled message).
- On mobile the topbar collapses to a single line: "Open today · Call · WhatsApp".
- It is controlled in Appearance → Header & Topbar, and the data comes from the Centre Profile.

**Menu bar:**
| # | Item | Implementation |
|---|---|---|
| 1 | **Logo "CITC [Centre name]"** | Logo + `{{centre.fullName}}` wordmark, links to `/` |
| 2 | **Courses** | **Auto mega menu** from Courses grouped by Subject: popular courses first, each with its duration, and a "View all courses" link. New menu item type `auto:courses-by-subject` |
| 3 | **Placements** | `/placements` page |
| 4 | **For Business** | Dropdown: Corporate Training (`/corporate-training`), Hire Our Students (`/hire-our-students`), Digital Services (`/digital-services`) |
| 5 | **Resources** | Dropdown: Student Stories, Trainers, Events, Blog, FAQs, Gallery |
| 6 | **Contact** | `/contact` |
| 7 | **Book Free Counselling** (button) | Opens the **counselling modal** (A7). The label is editable |

- The header is **sticky** on all screen sizes, so the Book button is always visible.
- On mobile, a hamburger opens a drawer with the same order. Courses appear as an accordion grouped by subject, and the Book button sits at the bottom.
- Seed this as the default header menu. It stays fully editable in Appearance → Menus: new item types `auto:courses-by-subject` and `action:open-counselling`, which any menu item or button can use.

**Mobile sticky bottom bar:** three equal buttons, **Call · WhatsApp · Book**. It shows on screens up to 1023px wide and is toggled in Appearance → Floating & Popups. It hides while the counselling modal is open. Add `padding-bottom` to the body so the bar never covers content or the footer.

## A6. Homepage sections (standard order)

These are new section types (or new variants of existing ones) in the section registry (doc 06). Each has its own admin controls, generated from its schema like every other section. The seed creates the homepage in this exact order, and the admin can reorder, hide or edit every section.

**Auto-hide rule.** Any section whose data source is empty, or below its `minItems`, is not rendered on the public site. In the builder it shows a grey "Hidden: needs at least N items" placeholder.

| # | Section | Section type / variant | Admin controls (content + settings) |
|---|---|---|---|
| 1 | **Hero** | `hero` / **`with-counselling-form`** (new) | Eyebrow, **H1 heading** (e.g. "Learn job-ready IT skills in {{centre.city}}"), **short answer** (40–60 words, written to answer "what does this centre teach and where"), 2–4 trust chips (e.g. Google rating, next batch, placed students; each from a computed fact or custom text), background/media upload, form title, form subtitle. Desktop: text on the left, form card on the right. **Mobile order: heading → short answer → form.** |
| 2 | **Centre at a glance** | `centre-at-a-glance` (new) | Choose and order the fact tiles: address, how to reach, hours, run by (photo + name), trainers count, next batch, fees from, Google rating. Each tile can be shown or hidden and its label edited. Values come from A3 and the Centre Profile. Variants: `tiles` and `list-with-photo`. Emits the LocalBusiness facts in JSON-LD (A9). |
| 3 | **Courses by subject** | `courses-by-subject` (new) | Subject tabs or chips ("All" first), popular courses first, max items, and a "View all courses" link. **Each card:** cover, title, subject, **duration**, **fees from**, **next batch date** (or "New batch soon"), mode, and two buttons: "View course" and **"Book"** (opens the modal with the course prefilled). Variants: `tabs-grid` and `carousel`. |
| 4 | **"Not sure which course?" strip** | `book-strip` (new) | Text (e.g. "Not sure which course is right for you?"), sub-text, button label, and background token. The button opens the counselling modal with `source=strip`. |
| 5 | **From first class to first job** | `process` / **`career-path`** (new variant) | Exactly 4 steps by default (Learn → Build → Get work-ready → Placement support), each with an icon, title, text and an optional link. Desktop: horizontal with connectors. Mobile: vertical timeline. |
| 6 | **Results** | `results` (new) | Picks PlacementStats (each shows "as of {month year}"; **the asOfDate is required**, so figures are always dated) + 3–6 Student Stories (photo, name, course, company, role, quote) + Hiring Partner logo strip (optional). A "See all stories" link. Variants: `stats-and-stories` and `stories-carousel`. |
| 7 | **Google reviews** | `reviews` (new) | Source: featured Reviews (Google first). Shows the overall rating and count from the Centre Profile with a "See all on Google" link, plus review cards (name, stars, date, text truncated with "Read more"). Variants: `carousel` and `grid`. Min items: 3. |
| 8 | **Why choose this centre** | `features` / **`with-lab-photo`** (new variant) | Lab photo upload (large) + proof points repeater (icon, title, text). Seeded points: local projects, trainer experience, small batch size (with number), AI in every course. |
| 9 | **Trainers** | `team` / source `kind=TRAINER` | Max items, each showing photo, name, specialisation, experience years, companies worked at, and courses taught, with a "Meet all trainers" link. Variants: `grid` and `carousel`. |
| 10 | **Upcoming batches and free workshop** | `upcoming-batches` (new) | Left: the next N batches (course, start date, timing, mode, **seats left** with a progress bar, a "Filling fast" badge, and a Book button with the course prefilled). Right: a highlighted **free workshop card** (next Event with `isFree=true`: date, time, seats left, "Reserve seat" which opens the modal with `interest=workshop:<slug>`). Past batches and events are hidden automatically. Fallback text when nothing is upcoming. |
| 11 | **For businesses** | `for-business` (new) | Three cards: Corporate Training, Hire Our Students, Digital Services. Each has an icon or image, title, text and link, and can be edited or hidden. Optional row of business testimonial logos. |
| 12 | **Visit the centre** | `visit-centre` (new) | Map embed (lazy-loaded behind a click-to-load facade for speed), address, "How to reach" text, **entrance photo**, today's hours plus the full week, and a "Get directions" button (Google Maps directions link). Everything comes from the Centre Profile. |
| 13 | **FAQs** | `faq` (existing) | Source: manual or by scope. Shows the centre/general counter warning in the builder. Emits FAQPage JSON-LD. |
| 14 | **From the centre (blog)** | `blog-latest` (existing) + **`minItems: 3`** | Latest posts and events mixed or posts only. **Hidden until 3 real published posts exist.** |
| 15 | **Final call to action** | `cta-banner` / **`contact-strip`** (new variant) | Heading, text, and three buttons: **Call**, **WhatsApp**, **Book Free Counselling** (opens the modal). **No form in this section.** |
| 16 | **Footer** | global footer (Appearance → Footer) | Columns: About the centre (logo, short description, **run by**), Courses (top subjects), Quick links, Contact (address, hours, phone, WhatsApp, map link), **Other nearby CITC centres** (from the Centre Profile). Bottom bar: copyright, legal links. |

The existing generic sections (hero variants, services-grid, portfolio, etc.) stay available in the section gallery for other pages.

## A7. One counselling form, used everywhere

**One form only:** the system form with key `counselling`, seeded and locked, so it cannot be deleted or have its key changed.
- **Fields (fixed):** Name, Mobile (Indian format: 10 digits, +91 prefix shown, validated), Course of interest (a dropdown filled **automatically from published Courses** grouped by subject, plus "Not sure yet" and the next free workshop), and a **consent tick box** (required; its text is editable and links to the privacy policy).
- **What the admin can edit:** labels, placeholders, button text, success message, recipients, auto-reply (optional SMS/WhatsApp template text for future integration), lead response promise text. Admins **cannot add more fields** to this form, which keeps it short.
- **Hidden fields captured automatically:** `source` (`hero`, `header`, `course-card:<slug>`, `strip`, `batch:<id>`, `workshop:<slug>`, `final-cta`, `sticky-bar`, `popup`, `contact-page`), page URL, UTM parameters, device type.

**Frontend components** (in `packages/sections` / `packages/ui`):
- `<CounsellingForm variant="inline|modal" source prefillCourse />` is the single implementation.
- `<CounsellingModal />` is mounted once in the root layout. `openCounselling({ source, course? })` is a global client function. Every **Book** button, the header button, the strip, course cards, batch rows, the workshop card, the sticky bar and menu items of type `action:open-counselling` call it.
- In the **hero**, the inline form uses the same component.
- The modal is accessible: focus trap, Esc to close, returns focus to the button that opened it. It locks body scroll and goes full screen on mobile.
- **After submit:** a success state ("Thanks {name}! We'll call you within 2 working hours"), a WhatsApp button and a Call button, and the analytics event `generate_lead` with `source` and course.
- **Spam protection:** honeypot field, rate limit, and Turnstile/reCAPTCHA if keys are set in Integrations.
- **Duplicate check:** the same mobile number within 24 hours updates the existing lead with a new "touch" entry instead of creating a duplicate.

**Admin → Leads → Counselling Leads** (a new default view in Submissions):
- Columns: date, name, mobile (with click-to-call and WhatsApp icons), course, source, status, assigned to, and the **Edit** action.
- Statuses: **New → Called → Counselling booked → Visited → Enrolled / Not interested / Not reachable**, plus notes, a follow-up date and an assignee.
- Filters: status, course, source, date. CSV export.
- An Overview widget shows leads today, leads by source, and leads by course.
- The **homepage builder prevents a second form**: adding any form-type section to the homepage shows a warning ("The homepage already uses the counselling form in the hero"). The Contact page uses the same counselling form.

## A8. Inner pages to create (seeded, built from sections, fully editable)

| Route | Content |
|---|---|
| `/courses` | All courses, filter chips by subject, search, cards as in A6 #3 |
| `/courses/[subject]` | Subject page: intro + its courses |
| `/courses/[subject]/[course]` | Course detail: short answer, duration, fees from + fee note, mode, upcoming batches table with Book buttons, syllabus accordion, projects and outcomes, tools, trainers, related student stories, course FAQs, certificate, sticky "Book free counselling" side card (desktop) |
| `/placements` | Dated stats, all student stories (filter by course), hiring partners, placement process, CTA |
| `/corporate-training`, `/hire-our-students`, `/digital-services` | Business pages. Corporate training and hiring use a **business enquiry** form (separate audience, so this is allowed; it is never on the homepage). Digital services lists the Digital Services collection |
| `/student-stories`, `/student-stories/[slug]` | Story listing and detail |
| `/trainers`, `/trainers/[slug]` | Trainer listing and profile |
| `/events`, `/events/[slug]` | Upcoming and past events and workshops; "Reserve seat" opens the modal |
| `/blog`, `/faqs`, `/gallery`, `/gallery/[album]`, `/contact` | As before. Contact = Centre Profile data + map + run-by + counselling form |

Base paths are editable in Settings → Permalinks, as before.

## A9. SEO / GEO for centres (extends doc 10)
- **JSON-LD:**
  - `EducationalOrganization` + `LocalBusiness` for the centre: name, address, geo, openingHoursSpecification, telephone, url, sameAs (Google Business profile), `parentOrganization`: CITC – The Hub of IT Pvt. Ltd.
  - `Course` on each course page, with `provider` and `hasCourseInstance` for each batch (startDate, courseMode, location) and `offers` (price `feeFrom`, priceCurrency INR).
  - `Event` for workshops and events (with `isAccessibleForFree`).
  - `Person` for trainers, `FAQPage`, and `BreadcrumbList`.
- **Do not** output `AggregateRating` or `Review` markup for Google reviews or the centre's own reviews. Google treats this as self-serving, and it can cause a manual action. Show the reviews visually only.
- **Titles and descriptions default to local intent,** e.g. `{course} Course in {{centre.city}} | Fees, Duration & Next Batch | CITC {{centre.name}}`.
- **GEO:**
  - The hero short answer, the course short answers and the Centre-at-a-glance facts are written in a factual, quotable style.
  - All figures carry an "as of" date, and every page shows "Last updated".
  - `/llms.txt` gets a **Centre facts** block (address, hours, run by, courses with fees and duration, next batches, rating with its as-of date).
- **The section editors show writing hints:** H1 under 60 characters and containing the city; short answer 40–60 words; at least half the FAQs about this centre.

---

# PART B — Page Builder v3 and CITC Rich-Text Editor v3

The current page editor is unreliable and missing features. **Rebuild it** on the architecture below. Reuse the existing section registry, schemas and components, but replace the editor state, form engine, preview link and editor UI where needed. The goal is an editor that feels like a modern site builder (in the spirit of Webflow or Framer page panels, but simpler), with zero lost work.

## B1. Builder architecture (to make it reliable)

**1. One state store per open page:** Zustand + Immer, in `apps/admin/features/builder/store.ts`.
- State: `{ page, sections[], selectedId, hoveredId, device, dirty, saveState, version, errors }`.
- Every change is an action: `addSection`, `updateField(path, value)`, `moveSection`, `duplicate`, `remove`, `toggleVisibility`, `setDeviceOverride`, `pasteSection`, and so on.
- **Undo/redo** via `zundo` (temporal middleware), 100 steps. Fast typing is grouped: changes within 500ms count as one undo step.
- The reducers have unit tests (Vitest).

**2. Schema-driven form engine** in `apps/admin/features/builder/fields/`:
- A **field registry** maps widget name → React component. Every widget is **controlled**, reads and writes by `path` (e.g. `content.steps.2.title`), and shows its validation error inline.
- Widgets: text, textarea, **rich text (CitcEditor, compact profile)**, **media (`<MediaField>`)**, media-multiple, link (internal page/item picker or URL + new tab), select, multi-select, colour token, icon picker (Lucide, searchable), number, slider, toggle, date, **repeater** (add, remove, duplicate, drag-reorder, collapse/expand, item title preview, min/max), **collection source picker** (latest/featured/manual/by-filter + limit), variable-aware text (shows the Insert-variable button).
- **Conditional fields:** a field can depend on another (`showIf`).
- **Per-device overrides:** padding, alignment, columns, visibility and font scale can be set separately for mobile, tablet and desktop. A device icon next to the field shows when an override exists.

**3. Preview iframe protocol**, in `apps/web/app/__builder/page.tsx`:
- A builder-only route that renders the `packages/sections` components on the client from posted data, with the site's real theme CSS, header and footer. It is protected by a signed builder token and set to noindex.
- Typed, versioned `postMessage` messages: `builder:ready`, `builder:load {page, sections, theme, centre}`, `builder:patch {sectionId, section}` (only the changed section is re-rendered), `builder:select {id}`, `preview:hover {id}`, `preview:click {id}`, `preview:inline-edit {id, path, value}`, `preview:height`. Every message's origin is validated.
- **Click any section in the preview to select it.** Hovering shows an outline with the section name and quick actions (move up/down, duplicate, hide, delete). The selected section scrolls into view.
- **Inline text editing:** headings, subtitles and button labels can be edited directly in the preview (contentEditable, plain text only), and the change syncs back to the store through `preview:inline-edit`.
- **Error boundary around each section.** A broken section shows a red "This section has an error: [message]" card in the preview instead of crashing the whole preview.
- **Device widths:** Mobile 375, Tablet 768, Laptop 1280, Desktop 1440, Wide 1920, plus a zoom-to-fit option.

**4. Saving:**
- Autosave the draft 1.5s after the last change (debounced), plus Ctrl+S.
- Save states: "Saved" · "Saving…" · "Unsaved changes" · "Offline – changes kept locally".
- **Optimistic concurrency:** the page has `version Int`. `PUT /draft` sends the version, and the API returns **409** if someone else saved in the meantime. A dialog then offers "Reload their version" or "Overwrite with mine".
- **Local backup:** the draft is mirrored to IndexedDB on every change, wrapped in try/catch. After a crash, the editor offers "Restore unsaved changes from {time}".
- A leave-page guard while there are unsaved changes.

## B2. Builder UI

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ← Pages | Page title ✎ | Draft ● | 📱 💻 🖥 ⤢ | ↶ ↷ | Saved ✓ | Preview | Publish ▾ │
├───────────────┬──────────────────────────────────────────┬───────────────────┤
│ LEFT PANEL    │              CANVAS (iframe)             │ RIGHT INSPECTOR   │
│ [Sections]    │                                          │ [Content][Design] │
│ [Add]         │   click / hover / inline-edit sections   │ [Advanced]        │
│ [Page]        │                                          │ schema-driven     │
│ layers list,  │                                          │ fields            │
│ drag reorder  │                                          │                   │
└───────────────┴──────────────────────────────────────────┴───────────────────┘
```

- **Top bar:** back, inline-editable page title, status badge, device switcher, undo/redo, save state, "Preview" (new tab, signed token), and a **Publish split button** (Publish now · Schedule… · Unpublish · Save as template).
- **Left panel:**
  - **Sections tab:** the layer list. Drag to reorder (dnd-kit, with keyboard reorder too), rename a section's label, eye toggle, lock toggle, and a per-device visibility icon. Right-click menu: duplicate, copy, paste, save as reusable, delete.
  - **Add tab:** the section gallery, grouped (Centre, Hero, Courses, Proof, People, Content, Business, Contact, Layout). It has search, **real thumbnails** (generated by a Playwright script `pnpm builder:thumbnails` from the seeded sections), saved sections and page templates. Drag a section onto the canvas or the layer list, or click to insert after the selected one.
  - **Page tab:** title, slug (with a redirect prompt when changed), parent, template, and SEO (meta, OG image upload, SERP + social preview cards, noindex, canonical, summary).
- **Right inspector:**
  - **Content tab:** the section's fields.
  - **Design tab:** variant picker with thumbnails, background (colour token / gradient / image upload / video upload / pattern), text tone, spacing, width, alignment, animation, per-device overrides.
  - **Advanced tab:** anchor ID, schedule show/hide window, CSS class, minItems, section JSON (view only, for debugging; Admin role only).
- **Empty page state:** "Start from a template" (including the **Centre Homepage** template from A6) or "Add your first section".
- **Keyboard shortcuts** (a "?" key shows the list): Ctrl+Z / Ctrl+Shift+Z, Ctrl+S, Ctrl+D (duplicate), Delete, Alt+↑/↓ (move), Ctrl+C / Ctrl+V (copy and paste a section, including between pages, via the clipboard as JSON), Esc (deselect), 1–5 (device sizes).
- **Collapsible panels.** At 1024–1279 px the inspector becomes an overlay drawer. Below 1024 px the builder shows a simplified mode: the layer list plus a full-screen field editor, with the preview as a toggle.
- **Publishing:** validation runs first. Errors appear in an "Issues" popover, and clicking one jumps to the field. Warnings (missing alt text, H1 too long, homepage second form, FAQ balance) can still be published, after confirming.
- **Revisions drawer:** a timeline of revisions (auto snapshots on publish plus manual "Save version" with a note), a **side-by-side preview** of any version, and Restore.

## B3. CITC Rich-Text Editor v3 (our own editor)

It is built on **TipTap v2+ (headless ProseMirror)**. **All UI is ours:** toolbar, menus, dialogs, node views, styles. It lives in `packages/editor` (moved out of the admin app so it can be tested on its own), and the admin imports it. Rendering on the public site uses `packages/renderer` (doc 07), with output that **matches** the editor.

**Layout:**
- A **sticky fixed toolbar** at the top of the editor: block type dropdown (Paragraph, H2, H3, H4), bold, italic, underline, strike, colour token, highlight, link, bullet list, numbered list, check list, align (left/centre), quote, insert ▾ (image, gallery, video, table, button, callout, columns, accordion, tabs, divider, CTA box, TL;DR, TOC, stats, icon list, code, HTML embed), **Insert variable ▾** (A1), undo/redo, and more ▾ (find & replace, word count, fullscreen, clear formatting, Markdown import).
- A **bubble menu** on text selection.
- A **"/" slash menu** with search, keyboard navigation and recently used blocks.
- A **block handle** (⋮⋮) on hover: drag to reorder, plus a menu with turn into, duplicate, copy link to heading, and delete.
- A **status footer:** words, characters, reading time, and a warnings count (missing alt text, heading order, empty links).

**Blocks — each one needs a proper node view in the editor and a matching renderer component:**
- **Image:** `<MediaField>`-style upload or library pick. Drag-drop or paste an image file to upload it. **No URL input.** Alt is required (red badge until filled), plus caption, size (small / medium / wide / full), align, link, and a resize handle that snaps to the sizes.
- **Gallery:** 2–4 columns, reorderable, captions.
- **Video:** upload our own video, or a YouTube/Vimeo link (shown as a facade thumbnail).
- **Table:** add/remove rows and columns, header row toggle, merge/split cells, column alignment, striped option. It scrolls horizontally on mobile in the renderer.
- **Callout** (info/success/warning/danger/tip), **Accordion** (add/remove items), **Tabs**, **Columns** (2/3, with drag between columns, stacked on mobile), **Button / button group** (label, link picker, style token, or the **"Open counselling form"** action), **CTA box**, **TL;DR / Key takeaways**, **Stats row**, **Icon list**, **Divider**, **Code block** (language select + highlighting), **TOC** (auto), **HTML embed** (Admin only, sanitised, with a warning).
- **Variable chip** (inline): `{{centre.name}}` shown as a coloured chip, resolved when rendered.

**Behaviour that must be correct** (these are the usual failure points; test each one):
1. **Toolbar clicks must not lose the selection:** use `onMouseDown={e => e.preventDefault()}` on toolbar buttons, and run commands with `editor.chain().focus()`.
2. **Next.js SSR:** create the editor with `immediatelyRender: false`, and load it client-side only, to avoid hydration errors.
3. **Controlled value:** set the content only on mount and when the *document id* changes, **not on every `value` prop change**. Doing it on every change causes cursor jumps and loops. Emit `onChange` as JSON, debounced at 300ms.
4. **Several editors on one screen** (repeaters, accordion items in the builder): each has its own instance, cleaned up with `editor.destroy()` on unmount. There are no shared extension instances and no duplicate extension names.
5. **Dialogs (link, image, variable) inside drawers or modals:** focus moves into the dialog and back to the editor afterwards. Clicking a dialog does not close the parent drawer.
6. **Paste cleanup** from Word, Google Docs, web pages and ChatGPT-style markdown: strip styles, fonts and spans, and convert headings, lists, links, tables and images (pasted images are uploaded through the media pipeline after the user confirms). Markdown pasted as text is converted (headings, lists, bold, links, code).
7. **Stored as a JSON object** (not a stringified JSON), validated by a Zod schema on the API. Unknown nodes are rejected with a clear error.
8. **Undo/redo** works for every block action, including node-view changes (image size, table edits).
9. **Keyboard:** Enter/Shift+Enter, Tab/Shift+Tab in lists and tables, Backspace at block start, arrow navigation into and out of node views, and Ctrl+K for a link.
10. **Accessibility:** every toolbar button has an aria-label and a tooltip with its shortcut, plus visible focus and screen-reader-friendly menus.

**Profiles:**
- `full`: blog posts, course body, pages, services.
- `compact`: section rich-text fields (paragraphs, H3/H4, lists, links, bold/italic, colour token, button, variables).
- `basic`: FAQ answers, short descriptions (paragraph, lists, links, bold/italic, variables).
- `inline`: single line (bold/italic, variables).

**Editor test page:** add `/dev/editor-playground` in the admin (Admin role only). It shows every block, a live JSON panel and a **side-by-side public renderer output**, which makes editor/renderer parity easy to check.

## B4. Tests (required)
- **Vitest:** builder store actions, undo grouping, conflict handling, `resolveVariables`, editor JSON schema validation, renderer output for every node, paste cleanup fixtures (sample Word HTML, Google Docs HTML, markdown).
- **Playwright:**
  - Build the full **Centre Homepage** from the template, edit a field in each of the 15 sections, reorder two sections, hide one on mobile, upload a hero image, publish, and verify the live page. Then repeat the check at 375, 768, 1280 and 1920 px with no horizontal overflow.
  - Rich text: type content, add each block type, upload an image by drag-drop, add a table and edit cells, insert a variable, save, reload, and confirm identical JSON and identical rendering on the public page.
  - Counselling: submit from the hero, header, course card, strip, batch row, workshop card, sticky bar and final CTA. All 8 submissions arrive in Counselling Leads with the correct `source` and course. A duplicate mobile number within 24 hours is merged.
  - Conflict: two browser contexts edit the same page, and the second save shows the 409 dialog.
- **axe** accessibility checks on the homepage, the course detail page, the counselling modal and the builder UI.

## B5. Acceptance criteria
- [ ] The header matches A5 exactly: topbar, menu order, sticky header, Book button. The Courses mega menu updates automatically when a course is added.
- [ ] The seeded homepage has the 16 parts in the exact order of A6, and every section is editable in the builder with the controls listed.
- [ ] There is only one lead form on the homepage (in the hero). Every Book button opens the same form, and the final CTA is a strip with no form. On mobile, the form sits below the heading and short answer, and the sticky Call/WhatsApp/Book bar works.
- [ ] Centre Profile values (name, hours, address, rating, run by, nearby centres) flow everywhere: topbar, sections, footer, JSON-LD, llms.txt and `{{centre.*}}` variables.
- [ ] Figures are always dated. Sample content is flagged in the admin and hidden in production. Sections without enough data hide themselves. The blog section appears only after 3 real posts.
- [ ] The builder: no lost work (autosave, IndexedDB restore, conflict dialog), click-to-select in the preview, inline text editing, undo/redo, per-device overrides, copy/paste between pages, revisions with preview, and real section thumbnails.
- [ ] Every rich-text feature in B3 works, and editor output and public rendering are identical (checked in the playground and in Playwright).
- [ ] All migrations run on the existing local Docker database without data loss. The seed is idempotent.
- [ ] `pnpm lint`, `typecheck`, `test`, `build`, `test:e2e` and Lighthouse (≥ 90 on the homepage, mobile and desktop) all pass. Both local dev and `pnpm prod:local` work.

## B6. Docs to update after implementing
`AGENTS.md` (product is now the CITC Sapphire centre website), `00_OVERVIEW.md`, `02_DATABASE.md` (new models), `06_SECTIONS_PAGE_BUILDER.md` (new sections, builder v3 architecture), `07_CONTENT_EDITOR.md` (editor v3, `packages/editor`), `08_FRONTEND.md` (menu, routes, sticky bar), `09_ADMIN_PANEL.md` (Centre Profile, Collections grouping, Modules, Counselling Leads), `10_SEO_GEO.md` (A9), `11_FORMS_LEADS.md` (A7), and `DECISIONS.md` (add: "2026-11-26 — Each deployment is one CITC Sapphire centre; one counselling form; builder and editor rebuilt (v3)").
