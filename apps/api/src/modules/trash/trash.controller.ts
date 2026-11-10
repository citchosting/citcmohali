// apps/api/src/modules/trash/trash.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentSite } from '../../common/decorators/current-site.decorator.js';
import type { SiteContext } from '../../common/decorators/current-site.decorator.js';
import { TrashService } from './trash.service.js';

@ApiTags('trash')
@Controller('admin/trash')
@UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
export class TrashController {
  constructor(private readonly trashService: TrashService) {}

  @Get()
  @Permissions('pages.delete')
  async list(@CurrentSite() site: SiteContext) {
    const items = await this.trashService.listTrash(site.id);
    return { data: items };
  }

  @Post(':entityType/:id/restore')
  @Permissions('pages.write')
  async restoreParam(
    @CurrentSite() site: SiteContext,
    @Param('entityType') entityType: string,
    @Param('id') id: string,
  ) {
    const res = await this.trashService.restoreItem(site.id, entityType, id);
    return { data: res };
  }

  @Post('restore')
  @Permissions('pages.write')
  async restore(
    @CurrentSite() site: SiteContext,
    @Body() body: { entityType: string; id: string },
  ) {
    const res = await this.trashService.restoreItem(site.id, body.entityType, body.id);
    return { data: res };
  }

  @Delete(':entityType/:id/purge')
  @Permissions('pages.delete')
  async purgeParam(
    @CurrentSite() site: SiteContext,
    @Param('entityType') entityType: string,
    @Param('id') id: string,
  ) {
    const res = await this.trashService.purgeItem(site.id, entityType, id);
    return { data: res };
  }

  @Delete('purge')
  @Permissions('pages.delete')
  async purge(
    @CurrentSite() site: SiteContext,
    @Body() body: { entityType: string; id: string },
  ) {
    const res = await this.trashService.purgeItem(site.id, body.entityType, body.id);
    return { data: res };
  }

  @Delete('empty')
  @Permissions('pages.delete')
  async empty(@CurrentSite() site: SiteContext) {
    return this.trashService.emptyTrash(site.id);
  }
}
