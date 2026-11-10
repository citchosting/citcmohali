// apps/api/src/modules/roles/roles.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { RolesService } from './roles.service.js';

@ApiTags('roles')
@Controller('admin/roles')
@UseGuards(AuthGuard, RbacGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Permissions('roles.read')
  async list() {
    const roles = await this.rolesService.listRoles();
    return { data: roles };
  }

  @Get(':id')
  @Permissions('roles.read')
  async getOne(@Param('id') id: string) {
    const role = await this.rolesService.getRole(id);
    return { data: role };
  }

  @Post()
  @Permissions('roles.write')
  async create(@Body() body: { name: string; permissions: string[] }) {
    const role = await this.rolesService.createRole(body);
    return { data: role };
  }

  @Put(':id')
  @Permissions('roles.write')
  async update(
    @Param('id') id: string,
    @Body() body: { name?: string; permissions?: string[] },
  ) {
    const role = await this.rolesService.updateRole(id, body);
    return { data: role };
  }

  @Delete(':id')
  @Permissions('roles.delete')
  async delete(@Param('id') id: string) {
    return this.rolesService.deleteRole(id);
  }
}
