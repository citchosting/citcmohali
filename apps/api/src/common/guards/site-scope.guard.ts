// apps/api/src/common/guards/site-scope.guard.ts

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { CurrentSiteProvider } from '../providers/current-site.provider.js';

@Injectable()
export class SiteScopeGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private currentSite: CurrentSiteProvider,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    // Inject the single site automatically
    request.site = this.currentSite.current;

    return true;
  }
}
