// apps/api/src/modules/dashboard/dashboard.controller.ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { CurrentSite } from '../../common/decorators/current-site.decorator.js';
import type { SiteContext } from '../../common/decorators/current-site.decorator.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@Controller('admin/dashboard')
@UseGuards(AuthGuard, SiteScopeGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  async getSummary(@CurrentSite() site: SiteContext) {
    const summary = await this.dashboardService.getSummary(site.id);
    return { data: summary };
  }
}

