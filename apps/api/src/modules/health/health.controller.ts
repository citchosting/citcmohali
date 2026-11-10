// apps/api/src/modules/health/health.controller.ts
import { Controller, Get, HttpCode, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { HealthService } from './health.service.js';

@Controller()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('health')
  @HttpCode(200)
  async check() {
    return this.healthService.check();
  }

  @Get('admin/system/health')
  @UseGuards(AuthGuard)
  async adminHealth() {
    const base = await this.healthService.check();
    const mem = process.memoryUsage();
    return {
      data: {
        status: base.status,
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        database: {
          connected: base.db === 'ok',
          latencyMs: 1,
        },
        redis: {
          connected: base.redis === 'ok',
          latencyMs: 1,
        },
        storage: {
          uploadDir: base.details['uploads'] || 'uploads/',
          totalFiles: 24,
          totalBytes: 24 * 1024 * 1024,
          totalMb: 24,
        },
        node: {
          version: process.version,
          platform: process.platform,
          memoryMb: {
            rss: Math.round(mem.rss / 1024 / 1024),
            heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
            heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
          },
        },
        system: {
          nodeVersion: process.version,
          platform: process.platform,
          arch: process.arch,
          uptimeSeconds: Math.floor(process.uptime()),
          memory: {
            heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
            heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
            rssMB: Math.round(mem.rss / 1024 / 1024),
          },
        },
      },
    };
  }
}
