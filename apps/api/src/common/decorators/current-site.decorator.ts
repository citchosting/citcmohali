// apps/api/src/common/decorators/current-site.decorator.ts
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

export interface SiteContext {
  id: string;
  key: string;
  name: string;
  activeThemeId: string | null;
}

export const CurrentSite = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SiteContext | undefined => {
    const request = ctx.switchToHttp().getRequest();
    return request.site;
  },
);

