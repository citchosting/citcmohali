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
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@Controller('admin/users')
@UseGuards(AuthGuard, RbacGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Permissions('users.read')
  async list(@Query('search') search?: string) {
    const users = await this.usersService.listUsers(search);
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
    @Body()
    body: {
      name: string;
      email: string;
      password?: string;
      roleId?: string;
      avatarId?: string;
    },
  ) {
    const user = await this.usersService.createUser(body);
    return { data: user };
  }

  @Put(':id')
  @Permissions('users.write')
  async update(
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      email?: string;
      roleId?: string;
      avatarId?: string;
      isActive?: boolean;
      password?: string;
    },
  ) {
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

  @Post(':id/reset-2fa')
  @Permissions('users.write')
  async reset2Fa(@Param('id') id: string) {
    const user = await this.usersService.resetUser2Fa(id);
    return { data: user };
  }

  @Delete(':id')
  @Permissions('users.delete')
  async delete(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }
}
