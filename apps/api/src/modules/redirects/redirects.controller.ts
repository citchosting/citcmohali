// apps/api/src/modules/redirects/redirects.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { RedirectsService } from './redirects.service.js';
import { RedirectSchemaZod } from '@citc/shared';

@ApiTags('redirects')
@Controller('admin')
@UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
export class RedirectsController {
  constructor(private readonly redirectsService: RedirectsService) {}

  @Get('redirects')
  @Permissions('redirects.read')
  async listRedirects(@CurrentSite() site: SiteContext, @Query('search') search?: string) {
    return this.redirectsService.listRedirects(site.id, search);
  }

  @Post('redirects')
  @Permissions('redirects.write')
  async createRedirect(@CurrentSite() site: SiteContext, @Body() body: any) {
    const parsed = RedirectSchemaZod.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.errors[0]?.message || 'Invalid redirect data');
    }
    return this.redirectsService.createRedirect(site.id, parsed.data);
  }

  @Put('redirects/:id')
  @Permissions('redirects.write')
  async updateRedirect(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() body: any) {
    return this.redirectsService.updateRedirect(site.id, id, body);
  }

  @Delete('redirects/:id')
  @Permissions('redirects.write')
  async deleteRedirect(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.redirectsService.deleteRedirect(site.id, id);
  }

  // --------------------------------------------------------------------------
  // 404 LOGS (ADMIN)
  // --------------------------------------------------------------------------

  @Get('not-found-logs')
  @Permissions('redirects.read')
  async listNotFoundLogs(@CurrentSite() site: SiteContext, @Query('limit') limit?: string) {
    return this.redirectsService.listNotFoundLogs(site.id, limit ? Number(limit) : 50);
  }

  @Delete('not-found-logs/:id')
  @Permissions('redirects.write')
  async deleteNotFoundLog(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.redirectsService.deleteNotFoundLog(site.id, id);
  }

  @Post('not-found-logs/clear')
  @Permissions('redirects.write')
  async clearNotFoundLogs(@CurrentSite() site: SiteContext) {
    return this.redirectsService.clearNotFoundLogs(site.id);
  }
}
