// apps/api/src/modules/pages/scheduled-publisher.service.ts
import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { prisma, Prisma } from '@citc/db';
import { RevalidateService } from '../revalidate/revalidate.service.js';

@Injectable()
export class ScheduledPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ScheduledPublisherService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly revalidateService: RevalidateService) {}

  onModuleInit() {
    this.logger.log('Starting ScheduledPublisher background monitor (checks every 10s)');
    // Run an initial check shortly after boot
    setTimeout(() => this.checkScheduledPages(), 2000);
    // Interval check every 10 seconds
    this.timer = setInterval(() => this.checkScheduledPages(), 10000);
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async checkScheduledPages(): Promise<number> {
    try {
      const now = new Date();
      const scheduledPages = await prisma.page.findMany({
        where: {
          status: 'SCHEDULED',
          scheduledAt: { lte: now },
          deletedAt: null,
        },
      });

      if (scheduledPages.length === 0) return 0;

      this.logger.log(`Found ${scheduledPages.length} scheduled page(s) ready for automatic publishing.`);

      for (const page of scheduledPages) {
        const draftSections = (page.draft as unknown[]) || (page.sections as unknown[]) || [];

        // 1. Create a revision snapshot
        await prisma.pageRevision.create({
          data: {
            pageId: page.id,
            createdById: page.updatedById || 'system',
            snapshot: draftSections as Prisma.InputJsonValue,
            note: `Automatically published by scheduler at ${now.toISOString()}`,
          },
        });

        // 2. Publish the page
        await prisma.page.update({
          where: { id: page.id },
          data: {
            sections: draftSections as Prisma.InputJsonValue,
            status: 'PUBLISHED',
            publishedAt: now,
            scheduledAt: null,
          },
        });

        // 3. Revalidate live site cache tags
        const slugTag = page.slug === '' ? 'page:home' : `page:${page.slug}`;
        await this.revalidateService.revalidateTags([`site:${page.siteId}`, slugTag]);

        this.logger.log(`Page "${page.title}" (slug: /${page.slug}) automatically published.`);
      }

      return scheduledPages.length;
    } catch (err: unknown) {
      this.logger.error(`Error during scheduled page check: ${String(err)}`);
      return 0;
    }
  }
}

