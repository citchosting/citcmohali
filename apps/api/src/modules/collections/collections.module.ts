// apps/api/src/modules/collections/collections.module.ts
import { Module } from '@nestjs/common';
import { CollectionsController } from './collections.controller.js';
import { CollectionsService } from './collections.service.js';
import { CentreCollectionsController } from './centre-collections.controller.js';
import { CentreCollectionsService } from './centre-collections.service.js';
import { RevalidateModule } from '../revalidate/revalidate.module.js';

@Module({
  imports: [RevalidateModule],
  controllers: [CollectionsController, CentreCollectionsController],
  providers: [CollectionsService, CentreCollectionsService],
  exports: [CollectionsService, CentreCollectionsService],
})
export class CollectionsModule {}

