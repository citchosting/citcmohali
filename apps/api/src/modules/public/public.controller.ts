// apps/api/src/modules/public/public.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Headers,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { PublicService } from './public.service.js';

@ApiTags('public')
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Public()
  @Get('site-context')
  async getSiteContext(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    return this.publicService.getSiteContext(hostQuery || hostHeader);
  }

  @Public()
  @Get('centre')
  async getCentre() {
    return this.publicService.getPublicCentre();
  }

  @Public()
  @Get('redirect')
  async getRedirect(
    @Query('siteId') siteId?: string,
    @Query('host') host?: string,
    @Query('path') path?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const targetHost = host || hostHeader;
    if (!path || (!siteId && !targetHost)) {
      throw new BadRequestException('path and either siteId or host are required');
    }
    return this.publicService.getRedirect({ siteId, host: targetHost }, path);
  }

  @Public()
  @Post('404-log')
  async recordNotFound(
    @Body() body: { path: string; referrer?: string },
    @Query('siteId') siteId?: string,
    @Query('host') host?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const targetHost = host || hostHeader;
    if (!body?.path) {
      throw new BadRequestException('path is required in request body');
    }
    return this.publicService.recordNotFound({ siteId, host: targetHost }, body.path, body.referrer);
  }
}
