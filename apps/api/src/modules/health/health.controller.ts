// apps/api/src/modules/health/health.controller.ts

import { Controller, Get, HttpCode } from '@nestjs/common';

import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @HttpCode(200)
  async check() {
    const result = await this.healthService.check();
    return result;
  }
}

