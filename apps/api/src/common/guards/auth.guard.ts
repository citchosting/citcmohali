// apps/api/src/common/guards/auth.guard.ts

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { jwtVerify } from 'jose';
import { loadConfig } from '@citc/config';
import { prisma } from '@citc/db';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        error: { code: 'UNAUTHORIZED', message: 'Missing or invalid Authorization header' },
      });
    }

    const token = authHeader.substring(7).trim();
    const config = loadConfig();

    try {
      const secret = new TextEncoder().encode(config.JWT_ACCESS_SECRET);
      const { payload } = await jwtVerify(token, secret);

      const userId = payload.sub;
      if (!userId || typeof userId !== 'string') {
        throw new UnauthorizedException({
          error: { code: 'INVALID_TOKEN', message: 'Malformed token payload' },
        });
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          roleId: true,
          role: {
            select: {
              id: true,
              name: true,
              permissions: true,
            },
          },
          isActive: true,
          lockedUntil: true,
        },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException({
          error: { code: 'USER_INACTIVE', message: 'User account is inactive or not found' },
        });
      }

      if (user.lockedUntil && user.lockedUntil > new Date()) {
        throw new UnauthorizedException({
          error: { code: 'ACCOUNT_LOCKED', message: 'Account is temporarily locked' },
        });
      }

      const isAdmin = user.role?.name === 'Admin';
      const permissions = isAdmin ? ['*'] : user.role?.permissions || [];

      request.user = {
        id: user.id,
        email: user.email,
        name: user.name,
        roleId: user.roleId,
        roleName: user.role?.name || null,
        permissions,
      };

      return true;
    } catch (err: unknown) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException({
        error: { code: 'UNAUTHORIZED', message: 'Invalid or expired access token' },
      });
    }
  }
}

