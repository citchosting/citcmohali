// apps/api/src/modules/users/users.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { prisma } from '@citc/db';

@Injectable()
export class UsersService {
  async listUsers(siteId?: string, search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (siteId) {
      where.memberships = {
        some: { siteId },
      };
    }

    return prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        isSuperAdmin: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        memberships: {
          include: {
            site: { select: { id: true, name: true, key: true } },
            role: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getUser(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        memberships: {
          include: {
            site: true,
            role: true,
          },
        },
      },
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async createUser(input: {
    name: string;
    email: string;
    password?: string;
    isSuperAdmin?: boolean;
    siteId?: string;
    roleId?: string;
  }) {
    const email = input.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestException(`User with email "${email}" already exists`);
    }

    const rawPassword = input.password || 'CitcUser@2026!';
    const passwordHash = await argon2.hash(rawPassword, { type: argon2.argon2id });

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
        isSuperAdmin: Boolean(input.isSuperAdmin),
        isActive: true,
      },
    });

    if (input.siteId && input.roleId) {
      await prisma.siteMembership.create({
        data: {
          userId: user.id,
          siteId: input.siteId,
          roleId: input.roleId,
        },
      });
    }

    return this.getUser(user.id);
  }

  async updateUser(
    id: string,
    input: {
      name?: string;
      email?: string;
      isSuperAdmin?: boolean;
      isActive?: boolean;
      roleId?: string;
      siteId?: string;
    },
  ) {
    await this.getUser(id);

    const data: any = {};
    if (input.name) data.name = input.name;
    if (input.email) data.email = input.email.trim().toLowerCase();
    if (input.isSuperAdmin !== undefined) data.isSuperAdmin = input.isSuperAdmin;
    if (input.isActive !== undefined) data.isActive = input.isActive;

    await prisma.user.update({
      where: { id },
      data,
    });

    // Update site role if provided
    if (input.siteId && input.roleId) {
      await prisma.siteMembership.upsert({
        where: {
          userId_siteId: {
            userId: id,
            siteId: input.siteId,
          },
        },
        update: { roleId: input.roleId },
        create: {
          userId: id,
          siteId: input.siteId,
          roleId: input.roleId,
        },
      });
    }

    return this.getUser(id);
  }

  async toggleUserActive(id: string) {
    const user = await this.getUser(id);
    return prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
    });
  }

  async deleteUser(id: string) {
    await this.getUser(id);
    await prisma.user.delete({ where: { id } });
    return { success: true };
  }
}
