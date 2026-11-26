// packages/shared/src/centre.ts
// CentreProfile Zod schema and resolveVariables helper (Doc 16 A1, A2)

import { z } from 'zod';

// ─── Centre Profile Schema ────────────────────────────────────────────────────

export const NearbycentreSchema = z.object({
  name: z.string(),
  city: z.string(),
  url: z.string().url().or(z.string().startsWith('/')),
  distance: z.string().optional(), // "5 km away"
});

export const OpeningHoursSchema = z.object({
  mon: z.string().optional(), // "9 AM – 8 PM"
  tue: z.string().optional(),
  wed: z.string().optional(),
  thu: z.string().optional(),
  fri: z.string().optional(),
  sat: z.string().optional(),
  sun: z.string().optional(), // undefined = closed
  holidayNote: z.string().optional(),
});

export const RunBySchema = z.object({
  name: z.string(),
  photoId: z.string().optional(),
  designation: z.string().optional(), // "Centre Head" / "Franchise Owner"
  bio: z.string().optional(),
  linkedinUrl: z.string().optional(),
  teamMemberId: z.string().optional(), // link to TeamMember record
});

export const GoogleRatingSchema = z.object({
  rating: z.number().min(1).max(5).optional(),
  reviewCount: z.number().int().nonnegative().optional(),
  asOfDate: z.string().optional(), // ISO date string
  reviewLink: z.string().url().optional(),
  placesApiSync: z.boolean().default(false),
});

export const FactOverrideSchema = z.object({
  hidden: z.boolean().optional(),
  label: z.string().optional(), // custom label override
  value: z.string().optional(), // manual value override (overrides computed)
});

export const CentreProfileSchema = z.object({
  // Identity tab
  name: z.string().min(1), // e.g. "Ahmedabad"
  fullName: z.string().optional(), // defaults to "CITC {{centre.name}}"
  city: z.string().optional(),
  area: z.string().optional(), // locality / area
  shortDescription: z.string().max(400).optional(), // used for AI answers + meta
  logoOverrideId: z.string().optional(),
  yearOpened: z.number().int().optional(),

  // Location tab
  address: z.object({
    street: z.string().optional(),
    area: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pin: z.string().optional(),
  }).optional(),
  mapEmbedUrl: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  googleBusinessUrl: z.string().optional(),
  howToReach: z.unknown().optional(), // TipTap JSON — nearest metro/bus, landmark, parking
  entrancePhotoId: z.string().optional(),
  labPhotoIds: z.array(z.string()).optional(),

  // Contact & hours tab
  phones: z.array(z.string()).optional(),
  whatsappNumber: z.string().optional(),
  whatsappTemplate: z.string().optional(), // prefilled message
  email: z.string().email().optional(),
  hours: OpeningHoursSchema.optional(),
  leadResponsePromise: z.string().optional(), // "We call back within 2 working hours"

  // Run by tab
  runBy: RunBySchema.optional(),

  // Google rating tab
  googleRating: GoogleRatingSchema.optional(),

  // Nearby centres tab
  nearbyCentres: z.array(NearbycentreSchema).optional(),

  // At-a-glance overrides tab
  overrides: z.object({
    nextBatchDate: FactOverrideSchema.optional(),
    feesFrom: FactOverrideSchema.optional(),
    trainerCount: FactOverrideSchema.optional(),
    googleRating: FactOverrideSchema.optional(),
    coursesCount: FactOverrideSchema.optional(),
    placedStudentsCount: FactOverrideSchema.optional(),
  }).optional(),
});

export type CentreProfile = z.infer<typeof CentreProfileSchema>;
export type NearbycentreType = z.infer<typeof NearbycentreSchema>;

// ─── Computed Centre Context ─────────────────────────────────────────────────

export interface CentreComputedFacts {
  nextBatchDate?: string;    // ISO date or undefined
  feesFrom?: string;         // "₹12,000" formatted
  trainerCount?: number;
  googleRating?: string;     // from profile (not computed)
  reviewCount?: number;      // from profile
  coursesCount?: number;
  placedStudentsCount?: string; // from latest PlacementStat
}

export interface CentreContext {
  profile: CentreProfile;
  computed: CentreComputedFacts;
}

// ─── Variable Resolution ─────────────────────────────────────────────────────

/**
 * Replace all {{centre.*}} variables in a text string with values from the
 * CentreContext. Unknown variables become empty string on public site.
 * Called server-side in the renderer and section components.
 */
export function resolveVariables(text: string, ctx: CentreContext): string {
  if (!text || typeof text !== 'string') return text;

  const { profile, computed } = ctx;
  const city = profile.city || '';
  const area = profile.area || '';

  const vars: Record<string, string> = {
    'centre.name': profile.name || '',
    'centre.fullName': profile.fullName || (profile.name ? `CITC ${profile.name}` : ''),
    'centre.city': city,
    'centre.area': area,
    'centre.phone': profile.phones?.[0] || '',
    'centre.whatsapp': profile.whatsappNumber || '',
    'centre.hours': formatTodayHours(profile.hours),
    'centre.nextBatchDate': computed.nextBatchDate
      ? formatDate(computed.nextBatchDate)
      : (profile.overrides?.nextBatchDate?.value || ''),
    'centre.feesFrom': computed.feesFrom || profile.overrides?.feesFrom?.value || '',
    'centre.trainerCount': computed.trainerCount?.toString() || profile.overrides?.trainerCount?.value || '',
    'centre.googleRating': computed.googleRating || profile.googleRating?.rating?.toString() || '',
    'centre.coursesCount': computed.coursesCount?.toString() || profile.overrides?.coursesCount?.value || '',
    'centre.placedStudentsCount': computed.placedStudentsCount || profile.overrides?.placedStudentsCount?.value || '',
  };

  return text.replace(/\{\{([^}]+)\}\}/g, (_match: string, key: string) => {
    const trimmed = key.trim();
    return vars[trimmed] ?? ''; // unknown vars → empty on public
  });
}

/**
 * Returns today's hours string from the hours table, e.g. "9 AM – 8 PM"
 */
function formatTodayHours(hours?: z.infer<typeof OpeningHoursSchema>): string {
  if (!hours) return '';
  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
  const today = days[new Date().getDay()] ?? 'mon';
  return hours[today] || 'Closed';
}

function formatDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

// ─── Module Flags ─────────────────────────────────────────────────────────────

export const DEFAULT_MODULES = {
  subjects: true,
  courses: true,
  batches: true,
  team: true,
  placements: true,
  reviews: true,
  events: true,
  gallery: true,
  blog: true,
  faqs: true,
  digitalServices: true,
  locations: true,
  // Disabled by default
  industries: false,
  portfolio: false,
  technologies: false,
  pricingPlans: false,
  awards: false,
} as const;

export type ModuleKey = keyof typeof DEFAULT_MODULES;
export type ModulesConfig = Partial<Record<ModuleKey, boolean>>;

