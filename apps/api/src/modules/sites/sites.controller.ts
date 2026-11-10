// apps/api/src/modules/sites/sites.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { SitesService } from './sites.service.js';

@ApiTags('sites')
@Controller()
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Get('admin/sites')
  @UseGuards(AuthGuard)
  async list(@CurrentUser() user: AuthUser) {
    const sites = await this.sitesService.listSites(user);
    return { data: sites };
  }

  @Get('admin/sites/:id')
  @UseGuards(AuthGuard)
  async getOne(@Param('id') id: string) {
    const site = await this.sitesService.getSite(id);
    return { data: site };
  }

  @Post('admin/sites')
  @UseGuards(AuthGuard)
  async createSite(
    @CurrentUser() user: AuthUser,
    @Body() body: { name: string; key: string; defaultLocale?: string; activeThemeId?: string; domain?: string },
  ) {
    if (!user.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can create new sites');
    }
    const site = await this.sitesService.createSite(body);
    return { data: site };
  }

  @Put('admin/sites/:id')
  @UseGuards(AuthGuard)
  async updateSite(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { name?: string; activeThemeId?: string; maintenance?: boolean; defaultLocale?: string },
  ) {
    if (!user.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can update site properties');
    }
    const site = await this.sitesService.updateSite(id, body);
    return { data: site };
  }

  @Delete('admin/sites/:id')
  @UseGuards(AuthGuard)
  async deleteSite(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    if (!user.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can delete sites');
    }
    return this.sitesService.deleteSite(id);
  }

  // Domain mappings
  @Post('admin/sites/:id/domains')
  @UseGuards(AuthGuard)
  async addDomain(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { host: string; isPrimary?: boolean },
  ) {
    if (!user.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can manage domains');
    }
    const domain = await this.sitesService.addDomain(id, body.host, body.isPrimary);
    return { data: domain };
  }

  @Delete('admin/sites/:id/domains/:domainId')
  @UseGuards(AuthGuard)
  async removeDomain(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('domainId') domainId: string,
  ) {
    if (!user.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can manage domains');
    }
    return this.sitesService.removeDomain(id, domainId);
  }

  @Patch('admin/sites/:id/domains/:domainId/primary')
  @UseGuards(AuthGuard)
  async setPrimaryDomain(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('domainId') domainId: string,
  ) {
    if (!user.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can set primary domain');
    }
    const domain = await this.sitesService.setPrimaryDomain(id, domainId);
    return { data: domain };
  }

  // Clone site
  @Post('admin/sites/:id/clone')
  @UseGuards(AuthGuard)
  async cloneSite(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body()
    body: {
      name: string;
      key: string;
      domain: string;
      themeId?: string;
      copyContent?: boolean;
    },
  ) {
    if (!user.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can clone sites');
    }
    const cloned = await this.sitesService.cloneSite(id, body);
    return { data: cloned };
  }

  // =========================================================================
  // CADDY ON-DEMAND TLS ASK ENDPOINT
  // Used by Caddy `on_demand_tls { ask http://api:4000/internal/tls-ask }`
  // =========================================================================

  @Public()
  @Get('internal/tls-ask')
  @HttpCode(200)
  async tlsAsk(@Query('domain') domain?: string) {
    if (!domain) {
      throw new NotFoundException('Domain parameter missing');
    }
    const allowed = await this.sitesService.checkTlsAsk(domain);
    if (!allowed) {
      throw new NotFoundException(`Domain ${domain} not registered in CITC Sapphire`);
    }
    return 'OK';
  }
}
