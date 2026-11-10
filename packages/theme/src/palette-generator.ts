// packages/theme/src/palette-generator.ts
// Generates complete light and dark palettes from a single primary hex color

import type { ColorPalette } from './schema.js';
import { checkContrast } from './contrast.js';

interface Hsl {
  h: number;
  s: number;
  l: number;
}

function hexToHsl(hex: string): Hsl {
  let cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    cleaned = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const r = parseInt(cleaned.substring(0, 2), 16) / 255;
  const g = parseInt(cleaned.substring(2, 4), 16) / 255;
  const b = parseInt(cleaned.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex({ h, s, l }: Hsl): string {
  const sNorm = s / 100;
  const lNorm = l / 100;

  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r = 0,
    g = 0,
    b = 0;

  if (0 <= h && h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (60 <= h && h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (120 <= h && h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (180 <= h && h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (240 <= h && h < 300) {
    r = x;
    g = 0;
    b = c;
  } else if (300 <= h && h < 360) {
    r = c;
    g = 0;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function getAccessibleForeground(bgHex: string): string {
  const whiteContrast = checkContrast('#FFFFFF', bgHex).ratio;
  const darkContrast = checkContrast('#0F172A', bgHex).ratio;
  return whiteContrast >= darkContrast ? '#FFFFFF' : '#0F172A';
}

export function generatePalettesFromPrimary(primaryHex: string): {
  light: ColorPalette;
  dark: ColorPalette;
} {
  const hsl = hexToHsl(primaryHex);

  // Secondary: offset hue by ~25° for analogous harmony, or complement
  const secondaryHex = hslToHex({
    h: (hsl.h + 30) % 360,
    s: Math.min(100, Math.max(30, hsl.s)),
    l: Math.min(65, Math.max(25, hsl.l - 5)),
  });

  // Accent: offset hue by ~180° (complementary) or high-saturation pop
  const accentHex = hslToHex({
    h: (hsl.h + 175) % 360,
    s: 90,
    l: 50,
  });

  // Light Palette
  const light: ColorPalette = {
    primary: primaryHex,
    primaryForeground: getAccessibleForeground(primaryHex),
    secondary: secondaryHex,
    secondaryForeground: getAccessibleForeground(secondaryHex),
    accent: accentHex,
    accentForeground: getAccessibleForeground(accentHex),
    background: '#FFFFFF',
    surface: '#F8FAFC',
    surfaceAlt: '#F1F5F9',
    foreground: '#0F172A',
    muted: '#E2E8F0',
    mutedForeground: '#64748B',
    border: '#E2E8F0',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
    heroOverlay: 'rgba(15, 23, 42, 0.75)',
    gradientFrom: primaryHex,
    gradientVia: secondaryHex,
    gradientTo: accentHex,
  };

  // Dark Palette: Lighter vibrant primary for dark backgrounds
  const darkPrimary = hslToHex({
    h: hsl.h,
    s: Math.min(95, hsl.s + 10),
    l: Math.min(75, Math.max(55, hsl.l + 15)),
  });

  const darkSecondary = hslToHex({
    h: (hsl.h + 30) % 360,
    s: Math.min(90, hsl.s + 5),
    l: Math.min(70, Math.max(50, hsl.l + 10)),
  });

  const darkAccent = hslToHex({
    h: (hsl.h + 175) % 360,
    s: 95,
    l: 65,
  });

  const dark: ColorPalette = {
    primary: darkPrimary,
    primaryForeground: getAccessibleForeground(darkPrimary),
    secondary: darkSecondary,
    secondaryForeground: getAccessibleForeground(darkSecondary),
    accent: darkAccent,
    accentForeground: getAccessibleForeground(darkAccent),
    background: '#0B1120',
    surface: '#0F172A',
    surfaceAlt: '#1E293B',
    foreground: '#F8FAFC',
    muted: '#1E293B',
    mutedForeground: '#94A3B8',
    border: '#334155',
    success: '#34D399',
    warning: '#FBBF24',
    danger: '#F87171',
    info: '#60A5FA',
    heroOverlay: 'rgba(3, 7, 18, 0.85)',
    gradientFrom: primaryHex,
    gradientVia: secondaryHex,
    gradientTo: accentHex,
  };

  return { light, dark };
}

