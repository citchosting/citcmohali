// apps/api/src/modules/roles/roles.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { prisma } from '@citc/db';

@Injectable()
export class RolesService {
  async listRoles() {
    return prisma.role.findMany({
      include: {
        _count: {
          select: { memberships: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getRole(id: string) {
    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        memberships: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            site: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!role) throw new NotFoundException(`Role ${id} not found`);
    return role;
  }

  async createRole(data: { name: string; permissions: string[] }) {
    const existing = await prisma.role.findUnique({ where: { name: data.name } });
    if (existing) {
      throw new BadRequestException(`Role with name "${data.name}" already exists`);
    }

    return prisma.role.create({
      data: {
        name: data.name,
        permissions: data.permissions || [],
        isSystem: false,
      },
    });
  }

  async updateRole(id: string, data: { name?: string; permissions?: string[] }) {
    const role = await this.getRole(id);

    const updateData: any = {};
    if (data.permissions) {
      updateData.permissions = data.permissions;
    }

    if (data.name && data.name !== role.name) {
      if (role.isSystem) {
        throw new BadRequestException('System role names cannot be renamed');
      }
      updateData.name = data.name;
    }

    return prisma.role.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteRole(id: string) {
    const role = await this.getRole(id);
    if (role.isSystem) {
      throw new BadRequestException('System built-in roles cannot be deleted');
    }

    await prisma.role.delete({ where: { id } });
    return { success: true };
  }
}

