// apps/api/src/modules/themes/themes.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { ThemesService, type CreateThemeDto, type UpdateThemeDto } from './themes.service.js';
import type { ThemeTokens } from '@citc/theme';

@ApiTags('themes')
@ApiBearerAuth()
@UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
@Controller('admin/themes')
export class ThemesController {
  constructor(private readonly themesService: ThemesService) {}

  @Get()
  @Permissions('themes.read')
  async findAll(@CurrentSite() site: SiteContext) {
    return this.themesService.findAll(site.id);
  }

  @Get(':id')
  @Permissions('themes.read')
  async findOne(@Param('id') id: string, @CurrentSite() site: SiteContext) {
    return this.themesService.findOne(id, site.id);
  }

  @Post()
  @Permissions('themes.write')
  async create(@CurrentSite() site: SiteContext, @Body() body: CreateThemeDto) {
    if (!body.name) throw new BadRequestException('Theme name is required');
    return this.themesService.create(site.id, body);
  }

  @Patch(':id')
  @Permissions('themes.write')
  async update(
    @Param('id') id: string,
    @CurrentSite() site: SiteContext,
    @Body() body: UpdateThemeDto,
  ) {
    return this.themesService.update(id, site.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions('themes.delete')
  async delete(@Param('id') id: string, @CurrentSite() site: SiteContext) {
    return this.themesService.delete(id, site.id);
  }

  @Post(':id/activate')
  @Permissions('themes.publish')
  async activate(@Param('id') id: string, @CurrentSite() site: SiteContext) {
    return this.themesService.activate(id, site.id);
  }

  @Get(':id/export')
  @Permissions('themes.read')
  async exportTheme(@Param('id') id: string, @CurrentSite() site: SiteContext) {
    return this.themesService.exportJson(id, site.id);
  }

  @Post('import')
  @Permissions('themes.write')
  async importTheme(
    @CurrentSite() site: SiteContext,
    @Body() body: { name?: string; tokens: ThemeTokens; customCss?: string },
  ) {
    return this.themesService.importJson(site.id, body);
  }
}

