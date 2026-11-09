// apps/api/src/modules/health/health.service.ts

import { Injectable } from '@nestjs/common';
import { prisma } from '@citc/db';
import { loadConfig } from '@citc/config';
import Redis from 'ioredis';
import { existsSync, accessSync, constants } from 'node:fs';
import { resolve } from 'node:path';

@Injectable()
export class HealthService {
  async check(): Promise<{
    status: 'ok' | 'degraded';
    db: 'ok' | 'error';
    redis: 'ok' | 'error';
    uploads: 'ok' | 'error';
    details: Record<string, string>;
  }> {
    const config = loadConfig();
    const details: Record<string, string> = {};
    let dbStatus: 'ok' | 'error' = 'error';
    let redisStatus: 'ok' | 'error' = 'error';
    let uploadsStatus: 'ok' | 'error' = 'error';

    // Check database
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'ok';
    } catch (err) {
      details['db'] = err instanceof Error ? err.message : String(err);
    }

    // Check Redis
    try {
      const redis = new Redis(config.REDIS_URL, {
        password: config.REDIS_PASSWORD,
        lazyConnect: true,
        connectTimeout: 3000,
      });
      await redis.ping();
      await redis.quit();
      redisStatus = 'ok';
    } catch (err) {
      details['redis'] = err instanceof Error ? err.message : String(err);
    }

    // Check uploads directory (readable and writable)
    try {
      const candidates = [
        resolve(config.UPLOAD_DIR),
        resolve(process.cwd(), '../../', config.UPLOAD_DIR),
        resolve(process.cwd(), '../', config.UPLOAD_DIR),
      ];
      const uploadPath = candidates.find((p) => existsSync(p)) ?? candidates[0];
      if (uploadPath && existsSync(uploadPath)) {
        accessSync(uploadPath, constants.R_OK | constants.W_OK);
        uploadsStatus = 'ok';
      } else {
        details['uploads'] = `Directory does not exist: ${uploadPath}`;
      }
    } catch (err) {
      details['uploads'] = err instanceof Error ? err.message : String(err);
    }

    const allOk = dbStatus === 'ok' && redisStatus === 'ok' && uploadsStatus === 'ok';

    return {
      status: allOk ? 'ok' : 'degraded',
      db: dbStatus,
      redis: redisStatus,
      uploads: uploadsStatus,
      details,
    };
  }
}

