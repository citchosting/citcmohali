// apps/api/src/modules/users/users.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@Controller('admin/users')
@UseGuards(AuthGuard, RbacGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Permissions('users.read')
  async list(
    @Query('siteId') siteId?: string,
    @Query('search') search?: string,
  ) {
    const users = await this.usersService.listUsers(siteId, search);
    return { data: users };
  }

  @Get(':id')
  @Permissions('users.read')
  async getOne(@Param('id') id: string) {
    const user = await this.usersService.getUser(id);
    return { data: user };
  }

  @Post()
  @Permissions('users.write')
  async create(
    @CurrentUser() currentUser: AuthUser,
    @Body()
    body: {
      name: string;
      email: string;
      password?: string;
      isSuperAdmin?: boolean;
      siteId?: string;
      roleId?: string;
    },
  ) {
    if (body.isSuperAdmin && !currentUser.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can grant Super Admin privileges');
    }
    const user = await this.usersService.createUser(body);
    return { data: user };
  }

  @Put(':id')
  @Permissions('users.write')
  async update(
    @CurrentUser() currentUser: AuthUser,
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      email?: string;
      isSuperAdmin?: boolean;
      siteId?: string;
      roleId?: string;
    },
  ) {
    if (body.isSuperAdmin && !currentUser.isSuperAdmin) {
      throw new NotFoundException('Only Super Admin can grant Super Admin privileges');
    }
    const user = await this.usersService.updateUser(id, body);
    return { data: user };
  }

  @Patch(':id/active')
  @Permissions('users.write')
  async setActive(
    @Param('id') id: string,
    @Body('isActive') isActive?: boolean,
  ) {
    if (typeof isActive === 'boolean') {
      const user = await this.usersService.updateUser(id, { isActive });
      return { data: user };
    }
    const user = await this.usersService.toggleUserActive(id);
    return { data: user };
  }

  @Patch(':id/toggle-active')
  @Permissions('users.write')
  async toggleActive(@Param('id') id: string) {
    const user = await this.usersService.toggleUserActive(id);
    return { data: user };
  }

  @Delete(':id')
  @Permissions('users.delete')
  async delete(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }
}
