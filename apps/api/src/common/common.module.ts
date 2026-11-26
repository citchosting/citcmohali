// apps/api/src/common/common.module.ts

import { Global, Module } from '@nestjs/common';
import { CurrentSiteProvider } from './providers/current-site.provider.js';
import { SiteScopeGuard } from './guards/site-scope.guard.js';
import { AuthGuard } from './guards/auth.guard.js';
import { RbacGuard } from './guards/rbac.guard.js';

@Global()
@Module({
  providers: [CurrentSiteProvider, SiteScopeGuard, AuthGuard, RbacGuard],
  exports: [CurrentSiteProvider, SiteScopeGuard, AuthGuard, RbacGuard],
})
export class CommonModule {}

