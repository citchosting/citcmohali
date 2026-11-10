// packages/shared/src/sections/common.schema.ts
import { z } from 'zod';

export const SectionBackgroundSchema = z.object({
  type: z.enum(['none', 'color', 'gradient', 'image', 'video', 'pattern']).default('none'),
  colorToken: z.string().optional(),
  imageUrl: z.string().optional(),
  videoId: z.string().optional(),
  overlayOpacity: z.number().min(0).max(1).optional(),
  pattern: z.enum(['grid', 'dots', 'blobs']).optional(),
});

export const SectionVisibilitySchema = z.object({
  mobile: z.boolean().default(true),
  tablet: z.boolean().default(true),
  desktop: z.boolean().default(true),
});

export const SectionScheduleSchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export const SectionHeadingSchema = z.object({
  eyebrow: z.string().optional(),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  align: z.enum(['left', 'center']).default('left'),
});

export const SectionSettingsSchema = z.object({
  anchorId: z.string().optional(),
  background: SectionBackgroundSchema.optional(),
  textTone: z.enum(['auto', 'light', 'dark']).default('auto'),
  paddingTop: z.enum(['none', 'sm', 'md', 'lg', 'xl']).default('md'),
  paddingBottom: z.enum(['none', 'sm', 'md', 'lg', 'xl']).default('md'),
  width: z.enum(['container', 'wide', 'full']).default('container'),
  align: z.enum(['left', 'center']).default('left'),
  animation: z.enum(['none', 'fade-up', 'fade', 'zoom', 'stagger']).default('none'),
  visibility: SectionVisibilitySchema.default({ mobile: true, tablet: true, desktop: true }),
  schedule: SectionScheduleSchema.optional(),
  heading: SectionHeadingSchema.optional(),
  cssClass: z.string().optional(),
});

export const CollectionSourceSchema = z.object({
  mode: z.enum(['latest', 'featured', 'manual', 'by-category']).default('latest'),
  ids: z.array(z.string()).optional(),
  limit: z.number().min(1).max(50).default(6),
  categoryId: z.string().optional(),
});

export const SectionInstanceSchema = z.object({
  id: z.string(),
  type: z.string(),
  variant: z.string(),
  enabled: z.boolean().default(true),
  content: z.record(z.unknown()),
  settings: SectionSettingsSchema.default({}),
  resolvedData: z.unknown().optional(),
});

