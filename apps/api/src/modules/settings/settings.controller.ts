// apps/api/src/modules/settings/settings.controller.ts
import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { SettingsService } from './settings.service.js';

@ApiTags('settings')
@ApiBearerAuth()
@UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
@Controller('admin/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @Permissions('settings.read')
  async getAllGroups(@CurrentSite() site: SiteContext) {
    return this.settingsService.getAllGroups(site.id);
  }

  @Get(':group')
  @Permissions('settings.read')
  async getGroup(@Param('group') group: string, @CurrentSite() site: SiteContext) {
    return this.settingsService.getGroup(site.id, group);
  }

  @Patch(':group')
  @Permissions('settings.write')
  async updateGroup(
    @Param('group') group: string,
    @CurrentSite() site: SiteContext,
    @Body() body: Record<string, unknown>,
  ) {
    return this.settingsService.updateGroup(site.id, group, body);
  }
}

