// apps/api/src/modules/pages/pages.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { PagesService } from './pages.service.js';

@ApiTags('pages')
@Controller()
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  // ---------------- PUBLIC ROUTE ----------------
  @Public()
  @Get('public/page')
  async getPublicPage(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
    @Query('slug') slug?: string,
    @Query('previewToken') previewToken?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    const targetSlug = slug !== undefined ? slug : '';
    return this.pagesService.getPublicPage(host, targetSlug, { previewToken });
  }

  // ---------------- ADMIN ROUTES ----------------
  @Get('admin/pages')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.read')
  async listPages(
    @CurrentSite() site: SiteContext,
    @Query('status') status?: string,
    @Query('locale') locale?: string,
  ) {
    return this.pagesService.listPages(site.id, { status, locale });
  }

  @Post('admin/pages')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.write')
  async createPage(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Body()
    dto: {
      title: string;
      slug: string;
      isHomepage?: boolean;
      template?: string;
      locale?: string;
    },
  ) {
    if (!dto.title || dto.slug === undefined) {
      throw new BadRequestException('title and slug are required');
    }
    return this.pagesService.createPage(site.id, user.id, dto);
  }

  @Get('admin/pages/templates')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.read')
  async listTemplates(@CurrentSite() site: SiteContext) {
    return this.pagesService.listTemplates(site.id);
  }

  @Post('admin/pages/templates')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.write')
  async createTemplate(
    @CurrentSite() site: SiteContext,
    @Body() dto: { name: string; sections: unknown; thumbnailId?: string },
  ) {
    if (!dto.name || !dto.sections) {
      throw new BadRequestException('name and sections are required');
    }
    return this.pagesService.createTemplate(site.id, dto);
  }

  @Get('admin/pages/saved-sections')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.read')
  async listSavedSections(@CurrentSite() site: SiteContext) {
    return this.pagesService.listSavedSections(site.id);
  }

  @Post('admin/pages/saved-sections')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.write')
  async createSavedSection(
    @CurrentSite() site: SiteContext,
    @Body() dto: { name: string; section: unknown },
  ) {
    if (!dto.name || !dto.section) {
      throw new BadRequestException('name and section are required');
    }
    return this.pagesService.createSavedSection(site.id, dto);
  }

  @Get('admin/pages/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.read')
  async getPage(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.pagesService.getPageById(site.id, id);
  }

  @Put('admin/pages/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.write')
  async updatePage(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body()
    dto: {
      title?: string;
      slug?: string;
      template?: string;
      draft?: unknown;
      seo?: unknown;
    },
  ) {
    return this.pagesService.updatePage(site.id, id, user.id, dto);
  }

  @Delete('admin/pages/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.delete')
  async deletePage(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.pagesService.deletePage(site.id, id);
  }

  @Post('admin/pages/:id/publish')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.publish')
  async publishPage(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.pagesService.publishPage(site.id, id, user.id);
  }

  @Post('admin/pages/:id/schedule')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.publish')
  async schedulePage(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body('scheduledAt') scheduledAtStr: string,
  ) {
    if (!scheduledAtStr) throw new BadRequestException('scheduledAt is required');
    const scheduledAt = new Date(scheduledAtStr);
    if (isNaN(scheduledAt.getTime())) {
      throw new BadRequestException('Invalid scheduledAt date format');
    }
    return this.pagesService.schedulePage(site.id, id, user.id, scheduledAt);
  }

  @Get('admin/pages/:id/preview-token')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.read')
  async getPreviewToken(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    const token = this.pagesService.generatePreviewToken(site.id, id);
    return { token };
  }

  @Get('admin/pages/:id/revisions')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.read')
  async listRevisions(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.pagesService.listRevisions(site.id, id);
  }

  @Post('admin/pages/:id/revisions/:revId/restore')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pages.write')
  async restoreRevision(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Param('revId') revId: string,
  ) {
    return this.pagesService.restoreRevision(site.id, id, revId, user.id);
  }
}
