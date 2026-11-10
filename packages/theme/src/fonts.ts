// packages/theme/src/fonts.ts

export interface AllowedFont {
  family: string;
  category: 'sans-serif' | 'serif' | 'display' | 'monospace';
  weights: number[];
}

export const ALLOWED_GOOGLE_FONTS: AllowedFont[] = [
  // Modern Corporate & SaaS Sans
  { family: 'Inter', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Plus Jakarta Sans', category: 'sans-serif', weights: [500, 600, 700, 800] },
  { family: 'DM Sans', category: 'sans-serif', weights: [400, 500, 700] },
  { family: 'Outfit', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Manrope', category: 'sans-serif', weights: [400, 500, 600, 700, 800] },
  { family: 'Poppins', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Montserrat', category: 'sans-serif', weights: [400, 500, 600, 700, 800] },
  { family: 'Urbanist', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Figtree', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Lexend', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Work Sans', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Rubik', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Sora', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Roboto', category: 'sans-serif', weights: [400, 500, 700] },
  { family: 'Open Sans', category: 'sans-serif', weights: [400, 500, 600, 700] },
  { family: 'Nunito Sans', category: 'sans-serif', weights: [400, 600, 700] },

  // Tech & Futuristic Display
  { family: 'Space Grotesk', category: 'display', weights: [500, 600, 700] },
  { family: 'Syne', category: 'display', weights: [600, 700, 800] },
  { family: 'Orbitron', category: 'display', weights: [600, 700, 800] },
  { family: 'Chakra Petch', category: 'display', weights: [500, 600, 700] },

  // Editorial & High-Trust Serif
  { family: 'Fraunces', category: 'serif', weights: [500, 600, 700] },
  { family: 'Playfair Display', category: 'serif', weights: [500, 600, 700] },
  { family: 'Lora', category: 'serif', weights: [400, 500, 600, 700] },
  { family: 'Merriweather', category: 'serif', weights: [400, 700] },
  { family: 'Cinzel', category: 'serif', weights: [600, 700] },
  { family: 'Cormorant Garamond', category: 'serif', weights: [500, 600, 700] },
  { family: 'Source Serif 4', category: 'serif', weights: [400, 600, 700] },

  // Monospace
  { family: 'Space Mono', category: 'monospace', weights: [400, 700] },
  { family: 'JetBrains Mono', category: 'monospace', weights: [400, 500, 700] },
  { family: 'Fira Code', category: 'monospace', weights: [400, 500, 700] },
];

export function getGoogleFontsUrl(families: string[]): string {
  const uniqueFamilies = Array.from(new Set(families)).filter((f) =>
    ALLOWED_GOOGLE_FONTS.some((af) => af.family.toLowerCase() === f.toLowerCase()),
  );

  if (uniqueFamilies.length === 0) return '';

  const params = uniqueFamilies
    .map((fam) => {
      const allowed = ALLOWED_GOOGLE_FONTS.find(
        (af) => af.family.toLowerCase() === fam.toLowerCase(),
      );
      const weights = allowed?.weights ?? [400, 600, 700];
      const encoded = fam.replace(/ /g, '+');
      return `family=${encoded}:wght@${weights.join(';')}`;
    })
    .join('&');

  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}

