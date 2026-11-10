// apps/api/src/modules/audit/audit.controller.ts
import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentSite } from '../../common/decorators/current-site.decorator.js';
import type { SiteContext } from '../../common/decorators/current-site.decorator.js';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { AuditService } from './audit.service.js';

@ApiTags('audit')
@Controller('admin/audit')
@UseGuards(AuthGuard, RbacGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Permissions('audit.read')
  async list(
    @CurrentUser() user: AuthUser,
    @CurrentSite() site?: SiteContext,
    @Query('entityType') entityType?: string,
    @Query('userId') userId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    // If super admin and no specific site query, allow viewing all sites
    const scopedSiteId = user.isSuperAdmin ? undefined : site?.id;

    const res = await this.auditService.listAuditLogs(scopedSiteId, {
      entityType,
      userId,
      search,
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 30,
    });

    return {
      data: {
        items: res.items,
        total: res.pagination.total,
        pagination: res.pagination,
      },
    };
  }
}
