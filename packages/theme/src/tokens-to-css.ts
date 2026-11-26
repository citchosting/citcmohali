// packages/theme/src/tokens-to-css.ts
import type { ThemeTokens, ColorPalette } from './schema.js';

function paletteToCssVars(palette: ColorPalette): string {
  const vars: string[] = [
    `--color-primary: ${palette.primary};`,
    `--color-primary-foreground: ${palette.primaryForeground};`,
    `--color-secondary: ${palette.secondary};`,
    `--color-secondary-foreground: ${palette.secondaryForeground};`,
    `--color-accent: ${palette.accent};`,
    `--color-accent-foreground: ${palette.accentForeground};`,
    `--color-background: ${palette.background};`,
    `--color-surface: ${palette.surface};`,
    `--color-surface-alt: ${palette.surfaceAlt};`,
    `--color-foreground: ${palette.foreground};`,
    `--color-muted: ${palette.muted};`,
    `--color-muted-foreground: ${palette.mutedForeground};`,
    `--color-border: ${palette.border};`,
    `--color-success: ${palette.success};`,
    `--color-warning: ${palette.warning};`,
    `--color-danger: ${palette.danger};`,
    `--color-info: ${palette.info};`,
    `--color-hero-overlay: ${palette.heroOverlay};`,
    `--gradient-from: ${palette.gradientFrom};`,
    `--gradient-to: ${palette.gradientTo};`,

    /* Essential Component & UI Aliases */
    `--color-text: ${palette.foreground};`,
    `--color-text-muted: ${palette.mutedForeground};`,
    `--color-text-heading: ${palette.foreground};`,
    `--color-primary-contrast: ${palette.primaryForeground};`,
    `--color-primary-subtle: ${palette.surfaceAlt};`,
    `--color-surface-hover: ${palette.surfaceAlt};`,
  ];

  if (palette.gradientVia) {
    vars.push(`--gradient-via: ${palette.gradientVia};`);
  }

  return vars.join('\n  ');
}

function generateShadows(shadowLevel: ThemeTokens['shadow']): string {
  switch (shadowLevel) {
    case 'none':
      return [
        '--shadow-sm: none;',
        '--shadow-md: none;',
        '--shadow-lg: none;',
        '--shadow-card: none;',
      ].join('\n  ');
    case 'strong':
      return [
        '--shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24);',
        '--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.16), 0 2px 4px -2px rgba(0, 0, 0, 0.16);',
        '--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.18), 0 4px 6px -4px rgba(0, 0, 0, 0.18);',
        '--shadow-card: 0 12px 24px -4px rgba(0, 0, 0, 0.16);',
      ].join('\n  ');
    case 'medium':
      return [
        '--shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.06);',
        '--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);',
        '--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);',
        '--shadow-card: 0 8px 16px -2px rgba(0, 0, 0, 0.08);',
      ].join('\n  ');
    case 'soft':
    default:
      return [
        '--shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.04);',
        '--shadow-md: 0 3px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05);',
        '--shadow-lg: 0 6px 12px -2px rgba(0, 0, 0, 0.06), 0 3px 6px -3px rgba(0, 0, 0, 0.06);',
        '--shadow-card: 0 4px 12px 0 rgba(0, 0, 0, 0.05);',
      ].join('\n  ');
  }
}

export function sanitizeCustomCss(css: string): string {
  return css
    .replace(/<\/style>/gi, '')
    .replace(/@import\s+[^;]+;/gi, '')
    .replace(/url\(\s*['"]?javascript:[^)]*['"]?\s*\)/gi, 'none');
}

export function tokensToCss(tokens: ThemeTokens, customCss?: string): string {
  const isDarkDefault = tokens.mode === 'dark' || tokens.mode === 'dark-only';
  const rootPalette = isDarkDefault ? tokens.colors.dark : tokens.colors.light;

  const headingFamily = `"${tokens.typography.headingFont.family}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const bodyFamily = `"${tokens.typography.bodyFont.family}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

  const css = `
:root {
  /* Colors */
  ${paletteToCssVars(rootPalette)}

  /* Typography */
  --font-heading: ${headingFamily};
  --font-body: ${bodyFamily};
  --font-size-base: ${tokens.typography?.baseSize ?? 16}px;
  --font-scale-ratio: ${tokens.typography?.scaleRatio ?? 1.25};
  --heading-weight: ${tokens.typography?.headingWeight ?? 700};
  --heading-letter-spacing: ${tokens.typography?.headingLetterSpacing ?? '-0.02em'};
  --body-line-height: ${tokens.typography?.bodyLineHeight ?? 1.6};

  /* Fluid Typography Scale */
  --text-xs: clamp(0.75rem, 0.7rem + 0.25vw, 0.8125rem);
  --text-sm: clamp(0.8125rem, 0.78rem + 0.2vw, 0.875rem);
  --text-base: clamp(0.9375rem, 0.9rem + 0.2vw, 1rem);
  --text-lg: clamp(1.0625rem, 1rem + 0.35vw, 1.1875rem);
  --text-xl: clamp(1.25rem, 1.15rem + 0.5vw, 1.4375rem);
  --text-2xl: clamp(1.5rem, 1.35rem + 0.75vw, 1.875rem);
  --text-3xl: clamp(1.875rem, 1.65rem + 1.1vw, 2.375rem);
  --text-4xl: clamp(2.25rem, 1.95rem + 1.5vw, 3rem);
  --text-5xl: clamp(2.75rem, 2.35rem + 2vw, 3.75rem);

  /* Radius */
  --radius-sm: ${tokens.radius.sm};
  --radius-md: ${tokens.radius.md};
  --radius-lg: ${tokens.radius.lg};
  --radius-xl: ${tokens.radius.xl};
  --radius-full: ${tokens.radius.full};
  --radius-card: ${tokens.radius?.lg ?? tokens.radius?.md ?? '12px'};
  --radius-button: ${tokens.radius?.md ?? '8px'};

  /* Shadows */
  ${generateShadows(tokens.shadow)}

  /* Layout */
  --container-max: ${tokens.layout.containerMax};
  --container-wide: ${tokens.layout.containerWide};
  --header-height: ${tokens.layout.headerHeight};
}

[data-theme="dark"], .dark {
  ${paletteToCssVars(tokens.colors.dark)}
}

[data-theme="light"] {
  ${paletteToCssVars(tokens.colors.light)}
}

${customCss ? `/* Custom CSS */\n${sanitizeCustomCss(customCss)}` : ''}
`.trim();

  return css;
}

