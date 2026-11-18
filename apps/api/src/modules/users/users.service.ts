// apps/api/src/modules/users/users.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { prisma } from '@citc/db';

@Injectable()
export class UsersService {
  private async assertNotLastActiveAdmin(userId: string, action: 'delete' | 'deactivate' | 'demote') {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    if (!user || user.role?.name !== 'Admin' || !user.isActive) {
      return; // not an active admin, safe
    }

    const adminRole = await prisma.role.findUnique({ where: { name: 'Admin' } });
    if (!adminRole) return;

    const activeAdminCount = await prisma.user.count({
      where: {
        roleId: adminRole.id,
        isActive: true,
      },
    });

    if (activeAdminCount <= 1) {
      throw new BadRequestException({
        error: {
          code: 'LAST_ADMIN_PROTECTED',
          message: `Cannot ${action} the last active Admin account in the system`,
        },
      });
    }
  }

  async listUsers(search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    return prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        avatarId: true,
        roleId: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
        isActive: true,
        twoFactorEnabled: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getUser(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
      },
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async createUser(input: {
    name: string;
    email: string;
    password?: string;
    roleId?: string;
    avatarId?: string;
  }) {
    const email = input.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestException(`User with email "${email}" already exists`);
    }

    const rawPassword = input.password || 'CitcUser@2026!';
    const passwordHash = await argon2.hash(rawPassword, { type: argon2.argon2id });

    // If roleId not specified, default to Editor
    let roleId = input.roleId;
    if (!roleId) {
      const editorRole = await prisma.role.findUnique({ where: { name: 'Editor' } });
      roleId = editorRole?.id;
    }

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
        roleId,
        avatarId: input.avatarId || null,
        isActive: true,
      },
    });

    return this.getUser(user.id);
  }

  async updateUser(
    id: string,
    input: {
      name?: string;
      email?: string;
      isActive?: boolean;
      roleId?: string;
      avatarId?: string;
      password?: string;
    },
  ) {
    const existing = await this.getUser(id);

    // Last-Admin protection checks
    if (input.isActive === false && existing.isActive) {
      await this.assertNotLastActiveAdmin(id, 'deactivate');
    }
    if (input.roleId && input.roleId !== existing.roleId) {
      const newRole = await prisma.role.findUnique({ where: { id: input.roleId } });
      if (newRole?.name !== 'Admin') {
        await this.assertNotLastActiveAdmin(id, 'demote');
      }
    }

    const data: any = {};
    if (input.name) data.name = input.name;
    if (input.email) data.email = input.email.trim().toLowerCase();
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.roleId !== undefined) data.roleId = input.roleId;
    if (input.avatarId !== undefined) data.avatarId = input.avatarId;

    if (input.password) {
      data.passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    }

    await prisma.user.update({
      where: { id },
      data,
    });

    return this.getUser(id);
  }

  async toggleUserActive(id: string) {
    const user = await this.getUser(id);
    if (user.isActive) {
      await this.assertNotLastActiveAdmin(id, 'deactivate');
    }
    return prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
    });
  }

  async resetUser2Fa(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return prisma.user.update({
      where: { id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
      },
    });
  }

  async deleteUser(id: string) {
    await this.getUser(id);
    await this.assertNotLastActiveAdmin(id, 'delete');
    await prisma.user.delete({ where: { id } });
    return { success: true };
  }
}
