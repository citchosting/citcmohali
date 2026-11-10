// apps/api/src/modules/trash/trash.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { prisma } from '@citc/db';

export interface TrashItem {
  id: string;
  title: string;
  entityType: 'page' | 'service' | 'industry' | 'project' | 'post' | 'faq' | 'job';
  deletedAt: string;
}

@Injectable()
export class TrashService {
  async listTrash(siteId: string): Promise<TrashItem[]> {
    const [pages, services, industries, projects, posts, faqs, jobs] = await Promise.all([
      prisma.page.findMany({
        where: { siteId, deletedAt: { not: null } },
        select: { id: true, title: true, deletedAt: true },
      }),
      prisma.service.findMany({
        where: { siteId, deletedAt: { not: null } },
        select: { id: true, title: true, deletedAt: true },
      }),
      prisma.industry.findMany({
        where: { siteId, deletedAt: { not: null } },
        select: { id: true, title: true, deletedAt: true },
      }),
      prisma.project.findMany({
        where: { siteId, deletedAt: { not: null } },
        select: { id: true, title: true, deletedAt: true },
      }),
      prisma.post.findMany({
        where: { siteId, deletedAt: { not: null } },
        select: { id: true, title: true, deletedAt: true },
      }),
      prisma.faq.findMany({
        where: { siteId, deletedAt: { not: null } },
        select: { id: true, question: true, deletedAt: true },
      }),
      prisma.job.findMany({
        where: { siteId, deletedAt: { not: null } },
        select: { id: true, title: true, deletedAt: true },
      }),
    ]);

    const items: TrashItem[] = [
      ...pages.map((p) => ({ id: p.id, title: p.title, entityType: 'page' as const, deletedAt: p.deletedAt!.toISOString() })),
      ...services.map((s) => ({ id: s.id, title: s.title, entityType: 'service' as const, deletedAt: s.deletedAt!.toISOString() })),
      ...industries.map((i) => ({ id: i.id, title: i.title, entityType: 'industry' as const, deletedAt: i.deletedAt!.toISOString() })),
      ...projects.map((pr) => ({ id: pr.id, title: pr.title, entityType: 'project' as const, deletedAt: pr.deletedAt!.toISOString() })),
      ...posts.map((p) => ({ id: p.id, title: p.title, entityType: 'post' as const, deletedAt: p.deletedAt!.toISOString() })),
      ...faqs.map((f) => ({ id: f.id, title: f.question, entityType: 'faq' as const, deletedAt: f.deletedAt!.toISOString() })),
      ...jobs.map((j) => ({ id: j.id, title: j.title, entityType: 'job' as const, deletedAt: j.deletedAt!.toISOString() })),
    ];

    return items.sort((a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime());
  }

  async restoreItem(siteId: string, entityType: string, id: string) {
    switch (entityType.toLowerCase()) {
      case 'page':
        await prisma.page.updateMany({ where: { id, siteId }, data: { deletedAt: null } });
        break;
      case 'service':
        await prisma.service.updateMany({ where: { id, siteId }, data: { deletedAt: null } });
        break;
      case 'industry':
        await prisma.industry.updateMany({ where: { id, siteId }, data: { deletedAt: null } });
        break;
      case 'project':
        await prisma.project.updateMany({ where: { id, siteId }, data: { deletedAt: null } });
        break;
      case 'post':
        await prisma.post.updateMany({ where: { id, siteId }, data: { deletedAt: null } });
        break;
      case 'faq':
        await prisma.faq.updateMany({ where: { id, siteId }, data: { deletedAt: null } });
        break;
      case 'job':
        await prisma.job.updateMany({ where: { id, siteId }, data: { deletedAt: null } });
        break;
      default:
        throw new BadRequestException(`Unknown entity type: ${entityType}`);
    }
    return { success: true, restored: true };
  }

  async purgeItem(siteId: string, entityType: string, id: string) {
    switch (entityType.toLowerCase()) {
      case 'page':
        await prisma.page.deleteMany({ where: { id, siteId } });
        break;
      case 'service':
        await prisma.service.deleteMany({ where: { id, siteId } });
        break;
      case 'industry':
        await prisma.industry.deleteMany({ where: { id, siteId } });
        break;
      case 'project':
        await prisma.project.deleteMany({ where: { id, siteId } });
        break;
      case 'post':
        await prisma.post.deleteMany({ where: { id, siteId } });
        break;
      case 'faq':
        await prisma.faq.deleteMany({ where: { id, siteId } });
        break;
      case 'job':
        await prisma.job.deleteMany({ where: { id, siteId } });
        break;
      default:
        throw new BadRequestException(`Unknown entity type: ${entityType}`);
    }
    return { success: true, purged: true };
  }

  async emptyTrash(siteId: string) {
    await Promise.all([
      prisma.page.deleteMany({ where: { siteId, deletedAt: { not: null } } }),
      prisma.service.deleteMany({ where: { siteId, deletedAt: { not: null } } }),
      prisma.industry.deleteMany({ where: { siteId, deletedAt: { not: null } } }),
      prisma.project.deleteMany({ where: { siteId, deletedAt: { not: null } } }),
      prisma.post.deleteMany({ where: { siteId, deletedAt: { not: null } } }),
      prisma.faq.deleteMany({ where: { siteId, deletedAt: { not: null } } }),
      prisma.job.deleteMany({ where: { siteId, deletedAt: { not: null } } }),
    ]);
    return { success: true, emptied: true };
  }
}

