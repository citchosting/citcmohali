// apps/api/src/modules/public/public.service.ts
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { prisma } from '@citc/db';
import { PRESET_SAPPHIRE_CORPORATE } from '@citc/theme';
import type { CentreContext } from '@citc/shared';
import { CentreContextService } from '../settings/centre-context.service.js';

export interface SiteContextResponse {
  site: {
    id: string;
    key: string;
    name: string;
    defaultLocale: string;
    locales: string[];
    maintenance: boolean;
  };
  theme: {
    id: string;
    name: string;
    tokens: Record<string, unknown>;
    customCss: string | null;
  };
  settings: Record<string, Record<string, unknown>>;
  menus: Record<string, unknown[]>;
  locations: unknown[];
  centre: CentreContext;
  modules: Record<string, boolean>;
  redirect?: {
    destination: string;
    permanent: boolean;
  } | null;
}

@Injectable()
export class PublicService {
  private readonly logger = new Logger(PublicService.name);

  constructor(private readonly centreContextService: CentreContextService) {}

  private async resolveSiteIdByHost(host: string): Promise<string | undefined> {
    const normalizedHost = host.toLowerCase().split(':')[0]?.trim() || 'localhost';

    const domain = await prisma.domain.findUnique({
      where: { host: normalizedHost },
    });

    let siteId: string | undefined = domain?.siteId;

    if (!siteId) {
      this.logger.debug(`Host "${normalizedHost}" not found in domains table. Looking for fallback.`);
      if (normalizedHost.includes('site2')) {
        const demo2Site = await prisma.site.findUnique({ where: { key: 'citc-demo2' } });
        if (demo2Site) siteId = demo2Site.id;
      } else {
        const mainSite = await prisma.site.findFirst({ where: { key: 'citc-main' } });
        if (mainSite) siteId = mainSite.id;
      }
    }

    return siteId;
  }

  async getSiteContext(siteIdOrHost?: string): Promise<SiteContextResponse> {
    const site =
      (await prisma.site.findFirst({
        where: { key: 'main' },
        include: {
          settings: true,
          menus: true,
          locations: true,
        },
      })) ||
      (await prisma.site.findFirst({
        include: {
          settings: true,
          menus: true,
          locations: true,
        },
      }));

    if (!site) {
      throw new NotFoundException('Site record not found');
    }

    // 4. Resolve active theme
    let themeData = null;
    if (site.activeThemeId) {
      themeData = await prisma.theme.findUnique({
        where: { id: site.activeThemeId },
      });
    }

    if (!themeData) {
      themeData = await prisma.theme.findFirst({
        where: { slug: 'sapphire-corporate' },
      });
    }

    const theme = {
      id: themeData?.id ?? 'default',
      name: themeData?.name ?? PRESET_SAPPHIRE_CORPORATE.name,
      tokens:
        (themeData?.tokens as Record<string, unknown>) ??
        (PRESET_SAPPHIRE_CORPORATE.tokens as unknown as Record<string, unknown>),
      customCss: themeData?.customCss ?? null,
    };

    // 5. Resolve settings (strip private scripts/integrations if any)
    const settings: Record<string, Record<string, unknown>> = {};
    if (site.settings) {
      const s = site.settings;
      settings.general = (s.general as Record<string, unknown>) || {};
      settings.contact = (s.contact as Record<string, unknown>) || {};
      settings.social = (s.social as Record<string, unknown>) || {};
      settings.header = (s.header as Record<string, unknown>) || {};
      settings.topbar = (settings.header.topbar as Record<string, unknown>) || {};
      settings.footer = (s.footer as Record<string, unknown>) || {};
      settings.floating = (s.floating as Record<string, unknown>) || {};
      settings.cookie = (s.cookie as Record<string, unknown>) || {};
      settings.seo = (s.seo as Record<string, unknown>) || {};
    }

    // 6. Resolve menus by key
    const menus: Record<string, unknown[]> = {};
    for (const m of site.menus) {
      menus[m.key] = (m.items as unknown[]) || [];
    }

    const [centre, modules] = await Promise.all([
      this.centreContextService.getCentreContext(site.id),
      this.centreContextService.getModules(site.id),
    ]);

    return {
      site: {
        id: site.id,
        key: site.key,
        name: site.name,
        defaultLocale: site.defaultLocale,
        locales: site.locales,
        maintenance: site.maintenance,
      },
      theme,
      settings,
      menus,
      locations: site.locations,
      centre,
      modules,
    };
  }

  async getPublicCentre() {
    const site =
      (await prisma.site.findFirst({ where: { key: 'main' }, select: { id: true } })) ||
      (await prisma.site.findFirst({ select: { id: true } }));
    if (!site) throw new NotFoundException('Site record not found');
    const [centre, modules] = await Promise.all([
      this.centreContextService.getCentreContext(site.id),
      this.centreContextService.getModules(site.id),
    ]);
    return { centre, modules };
  }

  async getRedirect(target: { siteId?: string; host?: string }, path: string) {
    let resolvedSiteId = target.siteId;
    if (!resolvedSiteId && target.host) {
      resolvedSiteId = await this.resolveSiteIdByHost(target.host);
    }
    if (!resolvedSiteId) return null;

    const redirect = await prisma.redirect.findUnique({
      where: {
        siteId_from: {
          siteId: resolvedSiteId,
          from: path,
        },
      },
    });

    if (!redirect || !redirect.isActive) return null;

    // Increment hit counter asynchronously
    prisma.redirect
      .update({
        where: { id: redirect.id },
        data: {
          hits: { increment: 1 },
        },
      })
      .catch(() => undefined);

    return {
      to: redirect.to,
      code: redirect.code,
    };
  }

  async recordNotFound(target: { siteId?: string; host?: string }, path: string, referrer?: string) {
    let resolvedSiteId = target.siteId;
    if (!resolvedSiteId && target.host) {
      resolvedSiteId = await this.resolveSiteIdByHost(target.host);
    }
    if (!resolvedSiteId) return null;

    const normalizedPath = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;

    return prisma.notFoundLog.upsert({
      where: {
        siteId_path: {
          siteId: resolvedSiteId,
          path: normalizedPath,
        },
      },
      update: {
        hits: { increment: 1 },
        lastSeenAt: new Date(),
        referrer: referrer || undefined,
      },
      create: {
        siteId: resolvedSiteId,
        path: normalizedPath,
        referrer,
        hits: 1,
        lastSeenAt: new Date(),
      },
    });
  }
}
