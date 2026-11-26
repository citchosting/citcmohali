// packages/db/src/index.ts
// Re-exports the Prisma client for use across the monorepo.

export {
  PrismaClient,
  Prisma,
  ContentStatus,
  MediaKind,
  MediaStatus,
  TeamKind,
  FaqScope,
  BatchStatus,
  EventType,
  ReviewSource,
  LeadStatus,
} from '@prisma/client';
export type {
  Site,
  Domain,
  SiteSetting,
  Theme,
  User,
  Role,
  RefreshToken,
  PasswordReset,
  Page,
  PageRevision,
  PageTemplate,
  SavedSection,
  Service,
  Industry,
  Project,
  Post,
  Category,
  Tag,
  TeamMember,
  Testimonial,
  Client,
  Faq,
  Technology,
  PricingPlan,
  Location,
  Job,
  Award,
  Menu,
  MediaFolder,
  Media,
  MediaUsage,
  Form,
  FormSubmission,
  JobApplication,
  NewsletterSubscriber,
  Redirect,
  NotFoundLog,
  AuditLog,
  Subject,
  Course,
  Batch,
  CentreEvent,
  PlacementStat,
  StudentStory,
  HiringPartner,
  Review,
  GalleryAlbum,
  CounsellingLead,
} from '@prisma/client';

import { PrismaClient } from '@prisma/client';
import { loadConfig } from '@citc/config';

// Ensure .env is loaded and config validated
const config = loadConfig();

// Singleton pattern to avoid too many connections in development (Next.js hot reload)
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: config.DATABASE_URL,
    log: config.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}

