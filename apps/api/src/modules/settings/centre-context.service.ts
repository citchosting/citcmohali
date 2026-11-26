// apps/api/src/modules/settings/centre-context.service.ts
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { prisma } from '@citc/db';
import { loadConfig } from '@citc/config';
import {
  type CentreContext,
  type CentreProfile,
  type CentreComputedFacts,
  DEFAULT_MODULES,
  type ModulesConfig,
} from '@citc/shared';

const CACHE_TTL_SECONDS = 300; // 5 minutes

@Injectable()
export class CentreContextService implements OnModuleDestroy {
  private readonly logger = new Logger(CentreContextService.name);
  private readonly redis: Redis;
  private readonly showSample: boolean;

  constructor() {
    const config = loadConfig();
    this.redis = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: 2,
      lazyConnect: true,
    });
    this.redis.on('error', (err) => {
      this.logger.warn(`Redis error in CentreContextService: ${err.message}`);
    });
    this.showSample = config.SHOW_SAMPLE_CONTENT;
  }

  async onModuleDestroy() {
    try {
      await this.redis.quit();
    } catch {
      // ignore disconnect errors on shutdown
    }
  }

  private cacheKey(siteId: string): string {
    return `centre-context:${siteId}`;
  }

  async invalidate(siteId: string): Promise<void> {
    try {
      await this.redis.del(this.cacheKey(siteId));
    } catch (err: unknown) {
      this.logger.warn(`Failed to invalidate centre context cache: ${String(err)}`);
    }
  }

  async getModules(siteId: string): Promise<Record<string, boolean>> {
    const setting = await prisma.siteSetting.findUnique({
      where: { siteId },
      select: { modules: true },
    });
    const saved = (setting?.modules as ModulesConfig | null) || {};
    return { ...DEFAULT_MODULES, ...saved };
  }

  async getCentreContext(siteId: string): Promise<CentreContext> {
    const key = this.cacheKey(siteId);
    try {
      const cached = await this.redis.get(key);
      if (cached) {
        return JSON.parse(cached) as CentreContext;
      }
    } catch {
      // fallback to DB on Redis miss/error
    }

    const sampleFilter = this.showSample ? {} : { isSample: false };
    const now = new Date();

    const [setting, nextBatch, minCourse, trainerCount, coursesCount, latestPlacedStat] =
      await Promise.all([
        prisma.siteSetting.findUnique({
          where: { siteId },
          select: { centre: true },
        }),
        prisma.batch.findFirst({
          where: {
            siteId,
            deletedAt: null,
            status: { in: ['OPEN', 'FILLING_FAST'] },
            startDate: { gte: now },
            ...sampleFilter,
          },
          orderBy: { startDate: 'asc' },
          select: { startDate: true },
        }),
        prisma.course.findFirst({
          where: {
            siteId,
            deletedAt: null,
            status: 'PUBLISHED',
            feeFrom: { gt: 0 },
            ...sampleFilter,
          },
          orderBy: { feeFrom: 'asc' },
          select: { feeFrom: true },
        }),
        prisma.teamMember.count({
          where: {
            siteId,
            deletedAt: null,
            status: 'PUBLISHED',
            kind: 'TRAINER',
            ...sampleFilter,
          },
        }),
        prisma.course.count({
          where: {
            siteId,
            deletedAt: null,
            status: 'PUBLISHED',
            ...sampleFilter,
          },
        }),
        prisma.placementStat.findFirst({
          where: {
            siteId,
            deletedAt: null,
            ...sampleFilter,
          },
          orderBy: [{ sortOrder: 'asc' }, { asOfDate: 'desc' }],
          select: { value: true, suffix: true },
        }),
      ]);

    const profile: CentreProfile = ((setting?.centre as CentreProfile | null) ?? {
      name: 'CITC Centre',
    });

    const formattedFee =
      minCourse?.feeFrom != null
        ? `₹${minCourse.feeFrom.toLocaleString('en-IN')}`
        : undefined;

    const computed: CentreComputedFacts = {
      nextBatchDate: nextBatch?.startDate ? nextBatch.startDate.toISOString() : undefined,
      feesFrom: formattedFee,
      trainerCount: trainerCount > 0 ? trainerCount : undefined,
      googleRating: profile.googleRating?.rating?.toString(),
      reviewCount: profile.googleRating?.reviewCount,
      coursesCount: coursesCount > 0 ? coursesCount : undefined,
      placedStudentsCount: latestPlacedStat
        ? `${latestPlacedStat.value}${latestPlacedStat.suffix || ''}`
        : undefined,
    };

    const ctx: CentreContext = { profile, computed };

    try {
      await this.redis.set(key, JSON.stringify(ctx), 'EX', CACHE_TTL_SECONDS);
    } catch {
      // ignore cache write errors
    }

    return ctx;
  }
}
