// apps/api/src/modules/users/users.controller.ts

import { Controller, Get, UseGuards } from '@nestjs/common';
import { prisma } from '@citc/db';

import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@Controller('admin/users')
@UseGuards(AuthGuard, RbacGuard)
export class UsersController {
  @Get()
  @Permissions('users.read')
  async list() {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        isSuperAdmin: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return { data: users };
  }
}

