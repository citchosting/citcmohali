// apps/api/src/common/guards/site-scope.guard.ts

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { prisma } from '@citc/db';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

@Injectable()
export class SiteScopeGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return true; // AuthGuard handles authentication

    const siteIdHeader = request.headers['x-site-id'] as string | undefined;

    // Some global admin routes (e.g. /admin/auth/*, /admin/sites) do not require a specific site
    const path = request.path || request.url;
    const isGlobalAdminRoute =
      path.startsWith('/admin/auth') ||
      path === '/admin/sites' ||
      path === '/health';

    if (!siteIdHeader) {
      if (isGlobalAdminRoute) return true;
      // If super admin has no site header, default to first site or allow if not strictly site-scoped
      if (user.isSuperAdmin) {
        const firstSite = await prisma.site.findFirst({ select: { id: true, key: true, name: true, activeThemeId: true } });
        if (firstSite) {
          request.site = firstSite;
        }
        return true;
      }
      throw new BadRequestException({
        error: { code: 'MISSING_SITE_HEADER', message: 'X-Site-Id header is required' },
      });
    }

    // Verify site exists
    const site = await prisma.site.findUnique({
      where: { id: siteIdHeader },
      select: { id: true, key: true, name: true, activeThemeId: true },
    });

    if (!site) {
      throw new BadRequestException({
        error: { code: 'INVALID_SITE', message: `Site '${siteIdHeader}' not found` },
      });
    }

    // Check membership / tenant isolation
    if (user.isSuperAdmin) {
      // Super admin has all permissions across all sites
      user.permissions = ['*'];
      request.site = site;
      return true;
    }

    const membership = await prisma.siteMembership.findUnique({
      where: {
        userId_siteId: {
          userId: user.id,
          siteId: site.id,
        },
      },
      include: {
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException({
        error: { code: 'TENANT_ACCESS_DENIED', message: 'You do not have access to this site' },
      });
    }

    user.roleId = membership.roleId;
    user.roleName = membership.role.name;
    user.permissions = membership.role.permissions;
    request.site = site;

    return true;
  }
}

