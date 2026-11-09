// apps/api/src/common/interceptors/audit-log.interceptor.ts

import {
  Injectable,
  type NestInterceptor,
  type ExecutionContext,
  type CallHandler,
} from '@nestjs/common';
import { type Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { prisma } from '@citc/db';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    // Only audit write operations: POST, PATCH, PUT, DELETE
    const isWrite = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method);
    if (!isWrite) {
      return next.handle();
    }

    // Skip auth routes (login/refresh/logout shouldn't pollute audit log or expose credentials in diff)
    const path = request.path || request.url;
    if (path.includes('/auth/login') || path.includes('/auth/refresh')) {
      return next.handle();
    }

    const user = request.user;
    const site = request.site;
    const ip = request.ip || request.headers['x-forwarded-for'] || request.socket?.remoteAddress;

    return next.handle().pipe(
      tap({
        next: async (data: unknown) => {
          try {
            // Extract action and entity from route path
            // e.g. /admin/pages/:id -> entityType: pages, action: PATCH
            const segments = path.replace(/^\/admin\//, '').split('/');
            const entityType = segments[0] || 'unknown';
            const entityId = segments[1] || (data && typeof data === 'object' && 'id' in data ? String((data as { id: unknown }).id) : undefined);

            // Redact sensitive fields from body diff
            const bodyCopy = { ...request.body };
            delete bodyCopy.password;
            delete bodyCopy.passwordHash;
            delete bodyCopy.twoFactorSecret;

            await prisma.auditLog.create({
              data: {
                siteId: site?.id ?? null,
                userId: user?.id ?? null,
                action: `${method} ${path}`,
                entityType,
                entityId: entityId || null,
                diff: bodyCopy,
                ip: typeof ip === 'string' ? ip : null,
              },
            });
          } catch (err) {
            // Fail safe: audit log failure should not crash the main request
            console.error('Failed to write audit log:', err);
          }
        },
      }),
    );
  }
}

