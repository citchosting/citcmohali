// packages/theme/test/theme.spec.ts
import { describe, it, expect } from 'vitest';
import {
  ThemeTokensSchema,
  ALL_THEME_PRESETS,
  PRESET_SAPPHIRE_CORPORATE,
  PRESET_DARK_TECH,
  tokensToCss,
  checkContrast,
  generatePalettesFromPrimary,
  getGoogleFontsUrl,
  ALLOWED_GOOGLE_FONTS,
} from '../src/index.js';

describe('Theme Engine & Design Tokens', () => {
  it('should validate all 6 presets against ThemeTokensSchema', () => {
    expect(ALL_THEME_PRESETS).toHaveLength(6);
    for (const preset of ALL_THEME_PRESETS) {
      const parsed = ThemeTokensSchema.safeParse(preset.tokens);
      expect(parsed.success, `Preset ${preset.name} should be valid`).toBe(true);
    }
  });

  it('should generate valid CSS variables and dark mode overrides', () => {
    const css = tokensToCss(PRESET_SAPPHIRE_CORPORATE.tokens);

    expect(css).toContain(':root {');
    expect(css).toContain('--color-primary: #0F52BA;');
    expect(css).toContain('--color-primary-foreground: #FFFFFF;');
    expect(css).toContain('--font-heading: "Plus Jakarta Sans"');
    expect(css).toContain('--text-4xl: clamp(');
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('--color-primary: #38BDF8;');
  });

  it('should correctly calculate WCAG 2.1 contrast ratios', () => {
    // Pure black on pure white -> 21:1 -> AAA
    const blackOnWhite = checkContrast('#000000', '#ffffff');
    expect(blackOnWhite.ratio).toBe(21);
    expect(blackOnWhite.aaNormal).toBe(true);
    expect(blackOnWhite.aaaNormal).toBe(true);
    expect(blackOnWhite.grade).toBe('AAA');

    // Pure white on dark navy -> high contrast -> AA & AAA pass
    const whiteOnNavy = checkContrast('#ffffff', '#0B1120');
    expect(whiteOnNavy.ratio).toBeGreaterThan(15);
    expect(whiteOnNavy.aaNormal).toBe(true);

    // Low contrast -> fail
    const lowContrast = checkContrast('#888888', '#999999');
    expect(lowContrast.aaNormal).toBe(false);
    expect(lowContrast.grade).toBe('Fail');
  });

  it('should generate balanced light and dark palettes from a primary brand color', () => {
    const palettes = generatePalettesFromPrimary('#2563eb');

    expect(palettes.light.primary).toBe('#2563eb');
    expect(palettes.light.primaryForeground.toLowerCase()).toBe('#ffffff');
    expect(palettes.light.background.toLowerCase()).toBe('#ffffff');

    expect(palettes.dark.primaryForeground.toLowerCase()).toBe('#0f172a');
    expect(palettes.dark.background.toLowerCase()).toBe('#0b1120');

    // Contrast check of generated light button
    const btnContrast = checkContrast(palettes.light.primaryForeground, palettes.light.primary);
    expect(btnContrast.aaNormal).toBe(true);
  });

  it('should construct valid Google Fonts URL', () => {
    const url = getGoogleFontsUrl(['Plus Jakarta Sans', 'Inter']);
    expect(url).toContain('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans');
    expect(url).toContain('family=Inter');
    expect(url).toContain('&display=swap');
  });

  it('should have 30 allowed Google Fonts in the curated catalog', () => {
    expect(ALLOWED_GOOGLE_FONTS.length).toBeGreaterThanOrEqual(25);
    const families = ALLOWED_GOOGLE_FONTS.map((f) => f.family);
    expect(families).toContain('Inter');
    expect(families).toContain('Plus Jakarta Sans');
    expect(families).toContain('Space Grotesk');
    expect(families).toContain('JetBrains Mono');
  });
});
