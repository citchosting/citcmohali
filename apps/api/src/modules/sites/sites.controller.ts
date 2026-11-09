// apps/api/src/modules/sites/sites.controller.ts

import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { prisma } from '@citc/db';

import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';

@Controller('admin/sites')
@UseGuards(AuthGuard)
export class SitesController {
  @Get()
  async list(@CurrentUser() user: AuthUser) {
    if (user.isSuperAdmin) {
      const sites = await prisma.site.findMany({
        include: {
          domains: true,
        },
        orderBy: { name: 'asc' },
      });
      return { data: sites };
    }

    const memberships = await prisma.siteMembership.findMany({
      where: { userId: user.id },
      include: {
        site: {
          include: { domains: true },
        },
        role: true,
      },
    });

    const sites = memberships.map((m) => ({
      ...m.site,
      userRole: m.role.name,
      permissions: m.role.permissions,
    }));

    return { data: sites };
  }

  @Get(':id')
  @UseGuards(SiteScopeGuard)
  async getOne(@Param('id') id: string) {
    const site = await prisma.site.findUniqueOrThrow({
      where: { id },
      include: {
        domains: true,
        settings: true,
      },
    });

    return { data: site };
  }
}

