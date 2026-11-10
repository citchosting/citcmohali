// apps/api/src/modules/revalidate/revalidate.module.ts
import { Module, Global } from '@nestjs/common';
import { RevalidateService } from './revalidate.service.js';

@Global()
@Module({
  providers: [RevalidateService],
  exports: [RevalidateService],
})
export class RevalidateModule {}

