// apps/api/src/modules/menus/menus.controller.ts
import {
  Controller,
  Get,
  Put,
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
import { MenusService, type MenuItem } from './menus.service.js';

@ApiTags('menus')
@ApiBearerAuth()
@UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
@Controller('admin/menus')
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get()
  @Permissions('menus.read')
  async findAll(@CurrentSite() site: SiteContext) {
    return this.menusService.findAll(site.id);
  }

  @Get(':key')
  @Permissions('menus.read')
  async findByKey(
    @Param('key') key: string,
    @CurrentSite() site: SiteContext,
  ) {
    return this.menusService.findByKey(site.id, key);
  }

  @Put(':key')
  @Permissions('menus.write')
  async updateMenu(
    @Param('key') key: string,
    @CurrentSite() site: SiteContext,
    @Body('items') items: MenuItem[],
    @Body('name') name?: string,
  ) {
    return this.menusService.updateMenu(site.id, key, items || [], name);
  }
}
