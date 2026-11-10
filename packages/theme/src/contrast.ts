// packages/theme/src/contrast.ts
// WCAG 2.1 Contrast Ratio Calculator

export interface ContrastResult {
  ratio: number;
  score: string; // e.g. "4.5:1"
  aaNormal: boolean; // >= 4.5:1
  aaLarge: boolean; // >= 3:1
  aaaNormal: boolean; // >= 7:1
  aaaLarge: boolean; // >= 4.5:1
  grade: 'AAA' | 'AA' | 'AA Large' | 'Fail';
}

function hexToRgb(hex: string): [number, number, number] {
  let cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    cleaned = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(cleaned, 16);
  if (isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function sRgbToLinear(c: number): number {
  const norm = c / 255;
  return norm <= 0.03928 ? norm / 12.92 : Math.pow((norm + 0.055) / 1.055, 2.4);
}

export function getLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  const rL = sRgbToLinear(r);
  const gL = sRgbToLinear(g);
  const bL = sRgbToLinear(b);
  return 0.2126 * rL + 0.7152 * gL + 0.0722 * bL;
}

export function checkContrast(foregroundHex: string, backgroundHex: string): ContrastResult {
  const lum1 = getLuminance(foregroundHex);
  const lum2 = getLuminance(backgroundHex);

  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  const ratio = Math.round(((brightest + 0.05) / (darkest + 0.05)) * 100) / 100;

  const aaNormal = ratio >= 4.5;
  const aaLarge = ratio >= 3.0;
  const aaaNormal = ratio >= 7.0;
  const aaaLarge = ratio >= 4.5;

  let grade: ContrastResult['grade'] = 'Fail';
  if (aaaNormal) grade = 'AAA';
  else if (aaNormal) grade = 'AA';
  else if (aaLarge) grade = 'AA Large';

  return {
    ratio,
    score: `${ratio.toFixed(1)}:1`,
    aaNormal,
    aaLarge,
    aaaNormal,
    aaaLarge,
    grade,
  };
}

