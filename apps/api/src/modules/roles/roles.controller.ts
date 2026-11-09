// apps/api/src/modules/roles/roles.controller.ts

import { Controller, Get, UseGuards } from '@nestjs/common';
import { prisma } from '@citc/db';

import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';

@Controller('admin/roles')
@UseGuards(AuthGuard, RbacGuard)
export class RolesController {
  @Get()
  @Permissions('roles.read')
  async list() {
    const roles = await prisma.role.findMany({
      orderBy: { name: 'asc' },
    });

    return { data: roles };
  }
}

