// apps/api/src/modules/audit/audit.service.ts
import { Injectable } from '@nestjs/common';
import { prisma } from '@citc/db';

@Injectable()
export class AuditService {
  async listAuditLogs(
    siteId?: string,
    query: {
      entityType?: string;
      userId?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 30)));
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (siteId) where.siteId = siteId;
    if (query.entityType) where.entityType = query.entityType;
    if (query.userId) where.userId = query.userId;
    if (query.search) {
      where.OR = [
        { action: { contains: query.search, mode: 'insensitive' } },
        { entityType: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true } },
          site: { select: { id: true, name: true, key: true } },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }
}

