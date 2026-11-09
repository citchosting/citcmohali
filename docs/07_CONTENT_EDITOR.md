# 07 — CITC Block Editor (our own editor)

Built on **TipTap (headless ProseMirror)** with our own UI. It is a reusable component, `<CitcEditor value onChange profile />`, in `apps/admin/components/editor`, and is used everywhere rich text appears (post body, service body, rich-text sections, FAQ answers…).

## 1. Storage
- Content is stored as **TipTap JSON** (`Json` column). Never as HTML.
- It is rendered on the public site by `packages/renderer`, a JSON → React renderer. It maps only the allowed nodes and marks, and drops anything unknown. It never uses `dangerouslySetInnerHTML`, except in the sanitised `htmlEmbed` node.
- The renderer also outputs: heading IDs (for a table of contents), reading time, plain text (for search, meta description fallback and llms.txt), and the list of media used (for `MediaUsage`).

## 2. Blocks (nodes)
Paragraph · Heading H2–H4 (H1 is reserved for the page title) · Bullet / numbered / **check list** · Blockquote (with citation) · **Image** (from the media library: alt is required, plus caption, size small/medium/wide/full, alignment, link) · **Gallery** (2–4 columns, lightbox) · **Video embed** (YouTube/Vimeo/our own media) · **Button / button group** (label, link, style token) · **Columns** (2 or 3, stacked on mobile) · **Table** (header row, striped, horizontal scroll on mobile) · **Code block** (language and syntax highlighting) · **Callout** (info / success / warning / danger / tip, with icon) · **Accordion** · **Tabs** · **Icon list** · **Divider** · **Stats row** · **TL;DR / Key takeaways box** (GEO) · **CTA box** · **Table of contents** (auto) · **HTML embed** (Admin+ only, sanitised).

## 3. Marks (inline)
Bold, italic, underline, strike, inline code, link (internal page picker or URL, new tab, nofollow/sponsored), **highlight** and **text colour**. The colour choices are **limited to theme tokens** (primary, secondary, accent, muted) and stored as token names, so content always matches the theme. There is also subscript/superscript.

## 4. Controlled formatting ("make content look nice")
- Font sizes, font families and arbitrary colours cannot be chosen. Typography comes from the theme.
- **Profiles** restrict the allowed blocks by context:
  - `full` (posts, services)
  - `basic` (FAQ answers, testimonials: paragraphs, lists, links, bold/italic)
  - `minimal` (subtitles: inline marks only)
- **Paste cleanup:** when pasting from Word, Google Docs or websites, strip inline styles, fonts, classes, spans and empty paragraphs. Map headings, lists, links, tables and images. Pasted external images are downloaded into the media library, after the user confirms.
- Spacing is consistent: margins come from the renderer's prose styles, and users can't add manual spacing. Two empty paragraphs in a row are collapsed.
- Heading hierarchy check: warn when H4 is used without an H3 above it.
- Headings must be unique within a document, for clean anchors.

## 5. UX
- **"/" slash menu** to insert blocks (with search and keyboard navigation).
- **Floating bubble toolbar** for text selection: bold, italic, link, highlight, colour token and turn-into.
- **Block handle** (⋮⋮) on hover: drag to reorder, duplicate, delete, turn into.
- Markdown shortcuts (`##`, `-`, `1.`, `>`, ``` ``` ```, `---`).
- Word and character count, reading time, an outline panel (headings), and fullscreen focus mode.
- Image upload by drag-drop or paste straight into the editor, which goes through the media pipeline (04).
- Autosave integration with the parent form, and an unsaved-changes guard.
- An SEO/readability side panel: keyword presence, paragraph length, images without alt text, link count.
- Accessibility: every toolbar button is keyboard-accessible with an ARIA label.

## 6. Rendering styles
`packages/renderer` ships `.citc-prose` styles that use theme variables: a readable measure (max ~72ch on `narrow`), a fluid type scale, styled tables, callouts, code, quotes, and responsive images with `SmartImage`. The admin preview and the public site use the same styles.
