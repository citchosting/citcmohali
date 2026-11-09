# 05 — Theme Engine

The goal: one codebase can look completely different on each domain. Everything visual comes from **design tokens** stored in the `Theme` table and applied as **CSS custom properties**. Tailwind classes reference those variables, so no component ever hard-codes a colour.

## 1. ThemeTokens (Zod schema in `packages/theme`)
```ts
{
  colors: {
    light: { primary, primaryForeground, secondary, secondaryForeground, accent, accentForeground,
             background, surface, surfaceAlt, foreground, muted, mutedForeground, border,
             success, warning, danger, info, heroOverlay, gradientFrom, gradientVia, gradientTo },
    dark:  { ...same keys }
  },
  mode: "light" | "dark" | "auto" | "light-only" | "dark-only",
  typography: {
    headingFont: { family, weights: number[], source: "google" | "system" },
    bodyFont:    { family, weights, source },
    baseSize: 16, scaleRatio: 1.25,            // fluid type scale generated with clamp()
    headingWeight: 700, headingLetterSpacing: "-0.02em", bodyLineHeight: 1.7
  },
  radius:  { sm, md, lg, xl, full },            // e.g. "6px" ...
  shadow:  "none" | "soft" | "medium" | "strong",
  buttons: { style: "solid" | "outline" | "soft" | "gradient", shape: "square" | "rounded" | "pill", uppercase: boolean },
  layout:  { containerMax: "1280px", containerWide: "1536px", sectionSpacing: "compact" | "normal" | "relaxed", headerHeight: "72px" },
  effects: { animations: "none" | "subtle" | "rich", glass: boolean, gradientBlobs: boolean, gridPattern: boolean },
  cards:   { style: "flat" | "bordered" | "elevated" | "glass" },
  images:  { radius: "md", hoverZoom: boolean }
}
```

## 2. How it is applied
1. The web root layout gets theme tokens from the site context.
2. `tokensToCss(tokens)` produces `:root{--color-primary:...;--radius-md:...;--font-heading:...}`, plus `[data-theme="dark"]{...}` and a fluid type scale (`--text-h1: clamp(...)`). The result is injected as an inline `<style>` in `<head>` on the server, so there is no flash.
3. Fonts load with `next/font/google` from a **fixed allowlist of about 30 Google fonts**: each one is pre-declared and the right one is picked at runtime. This keeps fonts self-hosted and fast. A system font stack is the fallback.
4. Tailwind v4 `@theme` maps to the variables: `--color-primary: var(--color-primary)` and so on. Components use `bg-primary text-primary-foreground rounded-md shadow-card`.
5. Dark mode toggles `data-theme` on `<html>` (stored in a cookie, so the server renders the right mode). In `auto` mode it follows `prefers-color-scheme`.
6. Variant tokens (button style, card style, animations) are exposed as `data-*` attributes on `<body>`. Components style themselves from those attributes.
7. The theme's `customCss` is appended last, after it has been sanitised (strip `</style>`, `@import` and `url(javascript:...)`).

## 3. Presets (seeded, global)
1. **Sapphire Corporate**: deep sapphire blue `#0F52BA`, accent cyan, Inter / Plus Jakarta Sans, rounded, soft shadows (default for CITC Main)
2. **Dark Tech**: near-black background, neon violet/cyan gradients, Space Grotesk, glass cards, grid pattern
3. **Minimal Light**: white, black primary, single accent, DM Sans, flat bordered cards
4. **Gradient Modern**: indigo→pink gradients, pill buttons, Manrope, rich animations
5. **Enterprise Navy**: navy and gold, serif headings (Fraunces) with sans body, square buttons
6. **Fresh Green**: emerald and teal, Outfit, relaxed spacing

## 4. Admin theme editor
- Pick a preset → **Duplicate as site theme** → edit → **Activate**. Presets themselves cannot be edited, only duplicated.
- Split screen: the controls are on the left, and a **live preview iframe** of the real site on the right, which receives tokens via `postMessage` and swaps CSS variables instantly. There are desktop, tablet and mobile toggles, plus light/dark toggles.
- Colour pickers show a **WCAG contrast badge** for each foreground/background pair (AA/AAA), and warn below 4.5:1.
- A "Generate palette from primary colour" helper produces shades and a matching dark palette automatically.
- Import and export themes as JSON, so a design can move between sites and domains.
- Activating a theme revalidates the tag `site:<id>`.

## 5. Editor and theme integration
The content editor (07) and section settings offer **only theme tokens** as colour choices: Primary, Secondary, Accent, Muted, Foreground and Surface. They are stored as token names (`"primary"`), never as hex values. When the theme changes, all content recolours automatically and stays on-brand.
