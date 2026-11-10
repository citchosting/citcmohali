// packages/shared/src/media.ts
import { z } from 'zod';

export const MediaVariantSchema = z.object({
  format: z.enum(['webp', 'avif', 'jpeg', 'png', 'gif']),
  width: z.number(),
  height: z.number().optional(),
  path: z.string().optional(),
  url: z.string(),
  bytes: z.number(),
});

export type MediaVariant = z.infer<typeof MediaVariantSchema>;

export const MediaKindSchema = z.enum([
  'IMAGE',
  'VIDEO',
  'DOCUMENT',
  'AUDIO',
  'SVG',
  'OTHER',
]);
export type MediaKind = z.infer<typeof MediaKindSchema>;

export const MediaStatusSchema = z.enum(['PROCESSING', 'READY', 'FAILED']);
export type MediaStatus = z.infer<typeof MediaStatusSchema>;

export const MediaItemSchema = z.object({
  id: z.string(),
  siteId: z.string(),
  folderId: z.string().nullable().optional(),
  kind: MediaKindSchema,
  status: MediaStatusSchema,
  originalName: z.string(),
  fileName: z.string(),
  storagePath: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number(),
  optimizedBytes: z.number().nullable().optional(),
  width: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
  durationSec: z.number().nullable().optional(),
  sha256: z.string(),
  variants: z.array(MediaVariantSchema).nullable().optional(),
  blurDataUrl: z.string().nullable().optional(),
  dominantColor: z.string().nullable().optional(),
  focalX: z.number().default(0.5),
  focalY: z.number().default(0.5),
  alt: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  caption: z.string().nullable().optional(),
  isPrivate: z.boolean().default(false),
  uploadedById: z.string(),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

export type MediaItem = z.infer<typeof MediaItemSchema>;

export const UpdateMediaMetadataSchema = z.object({
  alt: z.string().optional(),
  title: z.string().optional(),
  caption: z.string().optional(),
  focalX: z.number().min(0).max(1).optional(),
  focalY: z.number().min(0).max(1).optional(),
  folderId: z.string().nullable().optional(),
});

export type UpdateMediaMetadataInput = z.infer<typeof UpdateMediaMetadataSchema>;

export const CreateMediaFolderSchema = z.object({
  name: z.string().min(1).max(100),
  parentId: z.string().optional(),
});

export type CreateMediaFolderInput = z.infer<typeof CreateMediaFolderSchema>;

