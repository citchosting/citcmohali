// apps/api/src/common/guards/rbac.guard.ts

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException({
        error: { code: 'FORBIDDEN', message: 'User not authenticated' },
      });
    }

    // Admin role bypasses all permission checks
    if (user.roleName === 'Admin' || (user.permissions && user.permissions.includes('*'))) {
      return true;
    }

    const userPermissions: string[] = user.permissions || [];

    const hasAll = requiredPermissions.every((perm) =>
      userPermissions.includes(perm),
    );

    if (!hasAll) {
      throw new ForbiddenException({
        error: {
          code: 'FORBIDDEN',
          message: `Insufficient permissions. Required: ${requiredPermissions.join(', ')}`,
        },
      });
    }

    return true;
  }
}

