// apps/api/src/modules/media/media.types.ts
// Shared types for the media pipeline

export type QualityMode = 'lossless' | 'visually-lossless' | 'balanced';

export interface ImageVariant {
  width: number;
  format: 'webp' | 'avif' | 'jpeg' | 'png' | 'gif';
  url: string;
  bytes: number;
}

export interface ProcessImageJobData {
  mediaId: string;
  siteId: string;
  siteKey: string;
  tmpPath: string;
  finalDir: string;
  slug: string;
  ext: string;
  qualityMode: QualityMode;
  maxDimension: number;
  mimeType: string;
}

export interface ProcessSvgJobData {
  mediaId: string;
  tmpPath: string;
  finalPath: string;
}

export const ALLOWED_MIME_TYPES = {
  image: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/gif',
    'image/svg+xml',
  ],
  video: ['video/mp4', 'video/webm'],
  document: ['application/pdf'],
} as const;

export const ALL_ALLOWED_MIMES: string[] = [
  ...ALLOWED_MIME_TYPES.image,
  ...ALLOWED_MIME_TYPES.video,
  ...ALLOWED_MIME_TYPES.document,
];

export const FILE_SIZE_LIMITS: Record<string, number> = {
  'image/jpeg': 25 * 1024 * 1024,
  'image/png': 25 * 1024 * 1024,
  'image/webp': 25 * 1024 * 1024,
  'image/avif': 25 * 1024 * 1024,
  'image/gif': 25 * 1024 * 1024,
  'image/svg+xml': 2 * 1024 * 1024,
  'video/mp4': 200 * 1024 * 1024,
  'video/webm': 200 * 1024 * 1024,
  'application/pdf': 20 * 1024 * 1024,
};

export const QUEUE_NAME_MEDIA = 'media';
export const JOB_PROCESS_IMAGE = 'media:process-image';
export const JOB_PROCESS_SVG = 'media:process-svg';

