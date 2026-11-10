// apps/api/src/modules/pages/pages.module.ts
import { Module } from '@nestjs/common';
import { PagesController } from './pages.controller.js';
import { PagesService } from './pages.service.js';
import { ScheduledPublisherService } from './scheduled-publisher.service.js';
import { RevalidateModule } from '../revalidate/revalidate.module.js';

@Module({
  imports: [RevalidateModule],
  controllers: [PagesController],
  providers: [PagesService, ScheduledPublisherService],
  exports: [PagesService],
})
export class PagesModule {}

