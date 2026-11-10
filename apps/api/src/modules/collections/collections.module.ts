// apps/api/src/modules/collections/collections.module.ts
import { Module } from '@nestjs/common';
import { CollectionsController } from './collections.controller.js';
import { CollectionsService } from './collections.service.js';
import { RevalidateModule } from '../revalidate/revalidate.module.js';

@Module({
  imports: [RevalidateModule],
  controllers: [CollectionsController],
  providers: [CollectionsService],
  exports: [CollectionsService],
})
export class CollectionsModule {}

