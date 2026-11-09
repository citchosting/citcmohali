// apps/api/src/modules/users/users.module.ts

import { Module } from '@nestjs/common';

import { UsersController } from './users.controller.js';

@Module({
  controllers: [UsersController],
})
export class UsersModule {}

