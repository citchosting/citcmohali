// apps/api/src/modules/sites/sites.controller.ts
import {
  Controller,
  Get,
  Query,
  HttpCode,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { SitesService } from './sites.service.js';

@ApiTags('sites')
@Controller()
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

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
