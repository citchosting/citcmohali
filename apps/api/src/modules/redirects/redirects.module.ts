// apps/api/src/modules/redirects/redirects.module.ts
import { Module } from '@nestjs/common';
import { RedirectsService } from './redirects.service.js';
import { RedirectsController } from './redirects.controller.js';

@Module({
  controllers: [RedirectsController],
  providers: [RedirectsService],
  exports: [RedirectsService],
})
export class RedirectsModule {}

