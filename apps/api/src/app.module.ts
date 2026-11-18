// apps/api/src/app.module.ts

import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { resolve } from 'node:path';
import { loadConfig } from '@citc/config';

import { HealthModule } from './modules/health/health.module.js';
import { CommonModule } from './common/common.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { SitesModule } from './modules/sites/sites.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { ThemesModule } from './modules/themes/themes.module.js';
import { MenusModule } from './modules/menus/menus.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { PagesModule } from './modules/pages/pages.module.js';
import { CollectionsModule } from './modules/collections/collections.module.js';
import { MailModule } from './modules/mail/mail.module.js';
import { FormsModule } from './modules/forms/forms.module.js';
import { RedirectsModule } from './modules/redirects/redirects.module.js';
import { SeoModule } from './modules/seo/seo.module.js';
import { TrashModule } from './modules/trash/trash.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { PublicModule } from './modules/public/public.module.js';
import { RevalidateModule } from './modules/revalidate/revalidate.module.js';
import { AuditLogInterceptor } from './common/interceptors/audit-log.interceptor.js';

const config = loadConfig();

const staticModules = config.SERVE_UPLOADS
  ? [
      ServeStaticModule.forRoot({
        rootPath: resolve(process.cwd(), config.UPLOAD_DIR),
        serveRoot: '/uploads',
        serveStaticOptions: {
          index: false,
          setHeaders(
            res: { setHeader: (name: string, value: string) => void },
            filePath: string,
          ) {
            if (
              filePath.endsWith('/original.jpg') ||
              filePath.endsWith('/original.png') ||
              filePath.endsWith('/original.webp')
            ) {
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
    // --- Common Global Infrastructure ---
    CommonModule,

    // --- Global Revalidation ---
    RevalidateModule,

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
    ThemesModule,
    MenusModule,
    SettingsModule,
    PagesModule,
    CollectionsModule,
    MailModule,
    FormsModule,
    RedirectsModule,
    SeoModule,
    TrashModule,
    AuditModule,
    DashboardModule,
    PublicModule,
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
