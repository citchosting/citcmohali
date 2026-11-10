// apps/api/src/modules/redirects/redirects.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { prisma } from '@citc/db';
import { RedirectInput } from '@citc/shared';

@Injectable()
export class RedirectsService {
  async listRedirects(siteId: string, search?: string) {
    const where: any = { siteId };
    if (search) {
      where.OR = [
        { from: { contains: search, mode: 'insensitive' } },
        { to: { contains: search, mode: 'insensitive' } },
      ];
    }

    return prisma.redirect.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getRedirectById(siteId: string, id: string) {
    const redirect = await prisma.redirect.findFirst({
      where: { id, siteId },
    });
    if (!redirect) {
      throw new NotFoundException(`Redirect ${id} not found`);
    }
    return redirect;
  }

  async createRedirect(siteId: string, input: RedirectInput) {
    // Normalise 'from' to ensure leading slash and no trailing slash (unless root /)
    const normalizedFrom = input.from.length > 1 && input.from.endsWith('/') ? input.from.slice(0, -1) : input.from;

    const existing = await prisma.redirect.findUnique({
      where: {
        siteId_from: {
          siteId,
          from: normalizedFrom,
        },
      },
    });

    if (existing) {
      throw new BadRequestException(`A redirect for path "${normalizedFrom}" already exists`);
    }

    return prisma.redirect.create({
      data: {
        siteId,
        from: normalizedFrom,
        to: input.to,
        code: input.code || 301,
        isActive: input.isActive ?? true,
      },
    });
  }

  async updateRedirect(siteId: string, id: string, input: Partial<RedirectInput>) {
    await this.getRedirectById(siteId, id);

    const data: any = {};
    if (input.from !== undefined) {
      data.from = input.from.length > 1 && input.from.endsWith('/') ? input.from.slice(0, -1) : input.from;
    }
    if (input.to !== undefined) data.to = input.to;
    if (input.code !== undefined) data.code = input.code;
    if (input.isActive !== undefined) data.isActive = input.isActive;

    return prisma.redirect.update({
      where: { id },
      data,
    });
  }

  async deleteRedirect(siteId: string, id: string) {
    await this.getRedirectById(siteId, id);
    await prisma.redirect.delete({ where: { id } });
    return { success: true };
  }

  // --------------------------------------------------------------------------
  // 404 NOT FOUND LOGS
  // --------------------------------------------------------------------------

  async recordNotFound(siteId: string, path: string, referrer?: string) {
    const normalizedPath = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;

    return prisma.notFoundLog.upsert({
      where: {
        siteId_path: {
          siteId,
          path: normalizedPath,
        },
      },
      update: {
        hits: { increment: 1 },
        lastSeenAt: new Date(),
        referrer: referrer || undefined,
      },
      create: {
        siteId,
        path: normalizedPath,
        referrer,
        hits: 1,
        lastSeenAt: new Date(),
      },
    });
  }

  async listNotFoundLogs(siteId: string, limit: number = 50) {
    return prisma.notFoundLog.findMany({
      where: { siteId },
      orderBy: { hits: 'desc' },
      take: limit,
    });
  }

  async deleteNotFoundLog(siteId: string, id: string) {
    await prisma.notFoundLog.deleteMany({
      where: { id, siteId },
    });
    return { success: true };
  }

  async clearNotFoundLogs(siteId: string) {
    await prisma.notFoundLog.deleteMany({
      where: { siteId },
    });
    return { success: true };
  }
}

