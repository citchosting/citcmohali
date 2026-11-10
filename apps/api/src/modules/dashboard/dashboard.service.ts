// apps/api/src/modules/dashboard/dashboard.service.ts
import { Injectable } from '@nestjs/common';
import { prisma } from '@citc/db';
import { SeoService } from '../seo/seo.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly seoService: SeoService) {}

  async getSummary(siteId: string) {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const [
      leadsToday,
      leadsThisWeek,
      applicationsTotal,
      publishedPages,
      publishedPosts,
      draftPages,
      draftPosts,
      scheduledPages,
      scheduledPosts,
      recentSubmissions,
      recentActivity,
      allSubmissionsLast14Days,
      auditReport,
    ] = await Promise.all([
      prisma.formSubmission.count({
        where: { siteId, createdAt: { gte: startOfToday } },
      }),
      prisma.formSubmission.count({
        where: { siteId, createdAt: { gte: sevenDaysAgo } },
      }),
      prisma.jobApplication.count({
        where: { siteId },
      }),
      prisma.page.count({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
      }),
      prisma.post.count({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
      }),
      prisma.page.count({
        where: { siteId, status: 'DRAFT', deletedAt: null },
      }),
      prisma.post.count({
        where: { siteId, status: 'DRAFT', deletedAt: null },
      }),
      prisma.page.count({
        where: { siteId, status: 'SCHEDULED', deletedAt: null },
      }),
      prisma.post.count({
        where: { siteId, status: 'SCHEDULED', deletedAt: null },
      }),
      prisma.formSubmission.findMany({
        where: { siteId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { form: { select: { name: true, key: true } } },
      }),
      prisma.auditLog.findMany({
        where: { siteId },
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.formSubmission.findMany({
        where: { siteId, createdAt: { gte: fourteenDaysAgo } },
        select: { createdAt: true },
      }),
      this.seoService.getSeoAudit(siteId).catch(() => null),
    ]);

    // Build 14-day leads over time bucket
    const trendMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0]!;
      trendMap.set(key, 0);
    }

    for (const sub of allSubmissionsLast14Days) {
      const key = sub.createdAt.toISOString().split('T')[0]!;
      if (trendMap.has(key)) {
        trendMap.set(key, (trendMap.get(key) || 0) + 1);
      }
    }

    const leadsOverTime = Array.from(trendMap.entries()).map(([date, count]) => ({
      date,
      count,
    }));

    return {
      kpis: {
        leadsToday,
        leadsThisWeek,
        applicationsTotal,
        publishedPages,
        publishedPosts,
        draftsTotal: draftPages + draftPosts,
        scheduledTotal: scheduledPages + scheduledPosts,
        seoScore: auditReport?.score ?? 85,
      },
      leadsOverTime,
      recentSubmissions: recentSubmissions.map((s) => ({
        id: s.id,
        formName: s.form?.name || 'Form',
        status: s.status,
        name: (s.data as any)?.name || 'Anonymous',
        email: (s.data as any)?.email || '',
        createdAt: s.createdAt.toISOString(),
      })),
      recentActivity: recentActivity.map((a) => ({
        id: a.id,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        userName: a.user?.name || 'System',
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }
}

