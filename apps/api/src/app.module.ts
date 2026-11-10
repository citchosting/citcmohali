// apps/api/src/app.module.ts

import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { resolve } from 'node:path';
import { loadConfig } from '@citc/config';

import { HealthModule } from './modules/health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { SitesModule } from './modules/sites/sites.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { AuditLogInterceptor } from './common/interceptors/audit-log.interceptor.js';

const config = loadConfig();

const staticModules = config.SERVE_UPLOADS
  ? [
      ServeStaticModule.forRoot({
        rootPath: resolve(process.cwd(), config.UPLOAD_DIR),
        serveRoot: '/uploads',
        // /uploads/private/* is blocked by the PrivateGuard middleware in main.ts
        serveStaticOptions: {
          index: false,
          setHeaders(
            res: { setHeader: (name: string, value: string) => void },
            filePath: string,
          ) {
            if (filePath.endsWith('/original.jpg') || filePath.endsWith('/original.png') || filePath.endsWith('/original.webp')) {
              res.setHeader('Cache-Control', 'public, max-age=86400');
            } else {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            }
            res.setHeader('X-Content-Type-Options', 'nosniff');
          },
        },
      }),
    ]
  : [];

@Module({
  imports: [
    // --- Rate limiting ---
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
    }),

    // --- Redis / BullMQ ---
    BullModule.forRoot({
      connection: { url: config.REDIS_URL },
    }),

    // --- Static file serving for /uploads (dev only; production uses Caddy) ---
    ...staticModules,

    // --- Feature modules ---
    HealthModule,
    AuthModule,
    UsersModule,
    RolesModule,
    SitesModule,
    MediaModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditLogInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
