// apps/api/src/modules/settings/settings.controller.ts
import {
  Controller,
  Get,
  Patch,
  Put,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import type { ModulesConfig } from '@citc/shared';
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

  @Get('centre')
  @Permissions('settings.read')
  async getCentre(@CurrentSite() site: SiteContext) {
    return this.settingsService.getCentre(site.id);
  }

  @Put('centre')
  @Permissions('settings.write')
  async updateCentre(@CurrentSite() site: SiteContext, @Body() body: unknown) {
    return this.settingsService.updateCentre(site.id, body);
  }

  @Get('modules')
  @Permissions('settings.read')
  async getModules(@CurrentSite() site: SiteContext) {
    return this.settingsService.getModules(site.id);
  }

  @Put('modules')
  @Permissions('settings.write')
  async updateModules(@CurrentSite() site: SiteContext, @Body() body: ModulesConfig) {
    return this.settingsService.updateModules(site.id, body);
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

