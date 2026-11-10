// apps/api/src/modules/seo/seo.controller.ts
import {
  Controller,
  Get,
  Put,
  Body,
  Query,
  Headers,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { SeoService } from './seo.service.js';

@ApiTags('seo')
@Controller()
export class SeoController {
  constructor(private readonly seoService: SeoService) {}

  // =========================================================================
  // ADMIN SEO ENDPOINTS
  // =========================================================================

  @Get('admin/seo/audit')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('seo.read')
  async getSeoAudit(@CurrentSite() site: SiteContext) {
    return this.seoService.getSeoAudit(site.id);
  }

  @Get('admin/seo/settings')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('seo.read')
  async getSeoSettings(@CurrentSite() site: SiteContext) {
    return this.seoService.getSeoSettings(site.id);
  }

  @Put('admin/seo/settings')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('seo.write')
  async updateSeoSettings(@CurrentSite() site: SiteContext, @Body() body: any) {
    return this.seoService.updateSeoSettings(site.id, body);
  }

  // =========================================================================
  // PUBLIC ENDPOINTS FOR WEB (SITEMAP, LLMS.TXT, ROBOTS.TXT)
  // =========================================================================

  @Public()
  @Get('public/sitemap-data')
  async getSitemapData(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
    @Req() req?: Request,
  ) {
    const host = hostQuery || hostHeader || req?.headers.host || 'localhost';
    return this.seoService.getSitemapData(host);
  }

  @Public()
  @Get('public/llms-data')
  async getLlmsData(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
    @Req() req?: Request,
  ) {
    const host = hostQuery || hostHeader || req?.headers.host || 'localhost';
    return this.seoService.getLlmsData(host);
  }

  @Public()
  @Get('public/robots-config')
  async getRobotsConfig(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
    @Req() req?: Request,
  ) {
    const host = hostQuery || hostHeader || req?.headers.host || 'localhost';
    return this.seoService.getRobotsConfig(host);
  }
}
