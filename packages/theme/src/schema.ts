// packages/theme/src/schema.ts
import { z } from 'zod';

export const ColorPaletteSchema = z.object({
  primary: z.string(),
  primaryForeground: z.string(),
  secondary: z.string(),
  secondaryForeground: z.string(),
  accent: z.string(),
  accentForeground: z.string(),
  background: z.string(),
  surface: z.string(),
  surfaceAlt: z.string(),
  foreground: z.string(),
  muted: z.string(),
  mutedForeground: z.string(),
  border: z.string(),
  success: z.string().default('#10b981'),
  warning: z.string().default('#f59e0b'),
  danger: z.string().default('#ef4444'),
  info: z.string().default('#3b82f6'),
  heroOverlay: z.string().default('rgba(15, 23, 42, 0.7)'),
  gradientFrom: z.string(),
  gradientVia: z.string().optional(),
  gradientTo: z.string(),
});

export type ColorPalette = z.infer<typeof ColorPaletteSchema>;

export const FontConfigSchema = z.object({
  family: z.string(),
  weights: z.array(z.number()),
  source: z.enum(['google', 'system']).default('google'),
});

export type FontConfig = z.infer<typeof FontConfigSchema>;

export const TypographyTokensSchema = z.object({
  headingFont: FontConfigSchema,
  bodyFont: FontConfigSchema,
  baseSize: z.number().default(16),
  scaleRatio: z.number().default(1.25),
  headingWeight: z.number().default(700),
  headingLetterSpacing: z.string().default('-0.02em'),
  bodyLineHeight: z.number().default(1.7),
});

export type TypographyTokens = z.infer<typeof TypographyTokensSchema>;

export const RadiusTokensSchema = z.object({
  sm: z.string().default('4px'),
  md: z.string().default('8px'),
  lg: z.string().default('12px'),
  xl: z.string().default('16px'),
  full: z.string().default('9999px'),
});

export type RadiusTokens = z.infer<typeof RadiusTokensSchema>;

export const ButtonsTokensSchema = z.object({
  style: z.enum(['solid', 'outline', 'soft', 'gradient']).default('solid'),
  shape: z.enum(['square', 'rounded', 'pill']).default('rounded'),
  uppercase: z.boolean().default(false),
});

export type ButtonsTokens = z.infer<typeof ButtonsTokensSchema>;

export const LayoutTokensSchema = z.object({
  containerMax: z.string().default('1280px'),
  containerWide: z.string().default('1536px'),
  sectionSpacing: z.enum(['compact', 'normal', 'relaxed']).default('normal'),
  headerHeight: z.string().default('72px'),
});

export type LayoutTokens = z.infer<typeof LayoutTokensSchema>;

export const EffectsTokensSchema = z.object({
  animations: z.enum(['none', 'subtle', 'rich']).default('subtle'),
  glass: z.boolean().default(false),
  gradientBlobs: z.boolean().default(false),
  gridPattern: z.boolean().default(false),
});

export type EffectsTokens = z.infer<typeof EffectsTokensSchema>;

export const CardsTokensSchema = z.object({
  style: z.enum(['flat', 'bordered', 'elevated', 'glass']).default('bordered'),
});

export type CardsTokens = z.infer<typeof CardsTokensSchema>;

export const ImagesTokensSchema = z.object({
  radius: z.enum(['none', 'sm', 'md', 'lg', 'xl', 'full']).default('md'),
  hoverZoom: z.boolean().default(true),
});

export type ImagesTokens = z.infer<typeof ImagesTokensSchema>;

export const ThemeTokensSchema = z.object({
  colors: z.object({
    light: ColorPaletteSchema,
    dark: ColorPaletteSchema,
  }),
  mode: z.enum(['light', 'dark', 'auto', 'light-only', 'dark-only']).default('auto'),
  typography: TypographyTokensSchema,
  radius: RadiusTokensSchema,
  shadow: z.enum(['none', 'soft', 'medium', 'strong']).default('soft'),
  buttons: ButtonsTokensSchema,
  layout: LayoutTokensSchema,
  effects: EffectsTokensSchema,
  cards: CardsTokensSchema,
  images: ImagesTokensSchema,
});

export type ThemeTokens = z.infer<typeof ThemeTokensSchema>;

