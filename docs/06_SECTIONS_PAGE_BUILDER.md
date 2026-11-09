# 06 — Sections and Page Builder

## 1. SectionInstance (stored in `Page.sections` / `Page.draft`)
```ts
{
  id: string,                 // nanoid, stable for anchors/analytics
  type: SectionType,          // "hero", "services-grid", ...
  variant: string,            // layout variant of that type, e.g. "split-left"
  enabled: boolean,
  content: { ... },           // type-specific, validated by the type's Zod schema
  settings: SectionSettings   // common to all types
}
```

### Common SectionSettings
```ts
{
  anchorId?: string,
  background: { type: "none"|"color"|"gradient"|"image"|"video"|"pattern", colorToken?, imageId?, videoId?, overlayOpacity?, pattern?: "grid"|"dots"|"blobs" },
  textTone: "auto"|"light"|"dark",
  paddingTop: "none"|"sm"|"md"|"lg"|"xl", paddingBottom: same,
  width: "container"|"wide"|"full",
  align: "left"|"center",
  animation: "none"|"fade-up"|"fade"|"zoom"|"stagger",
  visibility: { mobile: boolean, tablet: boolean, desktop: boolean },
  schedule?: { from?: ISODate, to?: ISODate },
  heading?: { eyebrow?, title?, subtitle?, align? },   // shared section header used by most types
  cssClass?: string
}
```

## 2. Section registry
- `packages/shared/sections/<type>.schema.ts` holds the Zod `content` schema, the list of variants, default content and **field UI metadata** (label, widget: text | textarea | richtext | media | link | select | color-token | repeater | collection-picker | icon-picker | number | toggle).
- `packages/sections/<type>/` holds the React component and a component for each variant.
- The admin generates section forms automatically from the field metadata, so a new section type only needs a schema and a component.
- Sections that show collections (services, projects, posts, team, testimonials, clients, faqs, jobs, pricing, technologies) store a **source**: `{ mode: "latest"|"featured"|"manual"|"by-category", ids?, limit, categoryId? }`. The API resolves the items server-side.

## 3. Section types (v1)
| Type | Variants | Content highlights |
|---|---|---|
| `hero` | centered, split-left, split-right, video-bg, slider, animated-text, with-form | eyebrow, title (supports a highlighted word), subtitle, 1–2 CTAs, media, typing words[], trust badges, stats, slides[] |
| `logo-strip` | static-grid, marquee | source: clients |
| `services-grid` | cards, icon-list, bento, tabs, carousel | source: services, columns 2/3/4 |
| `about-intro` | image-left, image-right, collage | rich text, media[], bullet points, CTA, experience badge |
| `stats` | inline, cards, with-bg | items[{value, suffix, label, icon}], count-up animation |
| `features` / `why-choose-us` | grid, alternating, checklist | items[{icon, title, text}] |
| `process` | steps-horizontal, timeline-vertical, numbered-cards | steps[{title, text, icon}] |
| `industries` | grid, carousel | source: industries |
| `portfolio` | grid-filter, masonry, carousel, featured-large | source: projects, filters by service/industry |
| `tech-stack` | tabs-by-category, logo-grid, marquee | source: technologies |
| `testimonials` | carousel, grid, single-large, video | source: testimonials |
| `team` | grid, carousel | source: team |
| `pricing` | cards, comparison-table | source: pricing plans, monthly/yearly toggle |
| `cta-banner` | simple, split, with-image, gradient | title, text, CTAs |
| `blog-latest` | cards, list, featured+list | source: posts |
| `faq` | accordion, two-column | source: faqs (emits FAQPage schema) |
| `timeline` | vertical, horizontal | items[{year, title, text}] |
| `tabs` | horizontal, vertical | tabs[{label, richtext, media}] |
| `gallery` | grid, masonry, carousel + lightbox | media[] |
| `video` | inline, lightbox, bg | video media or YouTube/Vimeo URL (privacy-enhanced, facade loading) |
| `awards` | logo-row, cards | source: awards |
| `contact` | form+info, form+map, info-cards | formKey, show locations, map |
| `map` | single, multi-location | locations |
| `newsletter` | inline, card | title, text |
| `careers-list` | list, cards | source: jobs, filters |
| `rich-text` | narrow, wide, two-column | editor doc (07) |
| `image-text` | left, right | rich text + media |
| `custom-html` | - | sanitised HTML (super admin / admin only) |
| `spacer` / `divider` | - | size |

The detail templates for collection items (service detail, project detail, post detail, job detail) are also built from sections. Each collection type has an editable **default detail layout** (a PageTemplate) with dynamic slots such as `{{item.body}}` and `related-items`.

## 4. Page builder UI (admin)
- **Layout:** three panes.
  - Left: the section list (drag to reorder with dnd-kit, plus eye toggle, duplicate, delete and "save as reusable" buttons).
  - Centre: the **live preview iframe**, which renders `packages/sections` with the draft data, with device toggles for 360/768/1280/1920.
  - Right: the settings panel for the selected section, with Content, Design and Advanced tabs.
- **"+ Add section"** opens a gallery with thumbnails and search, including saved/reusable sections and starting from a page template.
- Clicking a section in the preview selects it. Hovering shows an outline and quick actions.
- Autosave the draft every 10 seconds. Undo/redo (Ctrl+Z / Ctrl+Shift+Z) for 50 steps.
- **Publish** and **Schedule** buttons. "Preview in new tab" uses a signed token.
- **Revisions** drawer: a list of revisions with restore.
- Validation: publishing is blocked while a section's content fails its schema, and the error is highlighted.
- Page settings drawer: title, slug (auto-generated from the title, editable, with a redirect suggestion when changed), template, parent, SEO tab (10) and locale.
