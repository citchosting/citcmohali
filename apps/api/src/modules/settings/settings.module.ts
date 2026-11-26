// apps/api/src/modules/settings/settings.module.ts
import { Global, Module } from '@nestjs/common';
import { SettingsController } from './settings.controller.js';
import { SettingsService } from './settings.service.js';
import { CentreContextService } from './centre-context.service.js';
import { AuthModule } from '../auth/auth.module.js';

@Global()
@Module({
  imports: [AuthModule],
  controllers: [SettingsController],
  providers: [SettingsService, CentreContextService],
  exports: [SettingsService, CentreContextService],
})
export class SettingsModule {}

