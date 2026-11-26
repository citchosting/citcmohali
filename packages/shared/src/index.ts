// packages/shared/src/index.ts
// Central export point for all shared Zod schemas, types, and constants.
// This package is imported by apps/api, apps/web, and apps/admin.

export * from './media.js';
export * from './sections/index.js';
export * from './forms.js';
export * from './seo.js';
export * from './centre.js';

export const SHARED_VERSION = '0.1.0';
