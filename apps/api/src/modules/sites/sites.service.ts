// apps/api/src/modules/sites/sites.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { prisma } from '@citc/db';
import type { AuthUser } from '../../common/decorators/current-user.decorator.js';

@Injectable()
export class SitesService {
  async listSites(user: AuthUser) {
    if (user.isSuperAdmin) {
      const sites = await prisma.site.findMany({
        include: {
          domains: true,
        },
        orderBy: { name: 'asc' },
      });

      const themeIds = sites.map((s) => s.activeThemeId).filter(Boolean) as string[];
      const themes = await prisma.theme.findMany({
        where: { id: { in: themeIds } },
      });
      const themeMap = new Map(themes.map((t) => [t.id, t]));

      return sites.map((s) => ({
        ...s,
        theme: s.activeThemeId ? themeMap.get(s.activeThemeId) || null : null,
      }));
    }

    const memberships = await prisma.siteMembership.findMany({
      where: { userId: user.id },
      include: {
        site: {
          include: { domains: true },
        },
        role: true,
      },
    });

    const themeIds = memberships.map((m) => m.site.activeThemeId).filter(Boolean) as string[];
    const themes = await prisma.theme.findMany({
      where: { id: { in: themeIds } },
    });
    const themeMap = new Map(themes.map((t) => [t.id, t]));

    return memberships.map((m) => ({
      ...m.site,
      theme: m.site.activeThemeId ? themeMap.get(m.site.activeThemeId) || null : null,
      userRole: m.role.name,
      permissions: m.role.permissions,
    }));
  }

  async getSite(id: string) {
    const site = await prisma.site.findUnique({
      where: { id },
      include: {
        domains: true,
        settings: true,
      },
    });
    if (!site) throw new NotFoundException(`Site ${id} not found`);

    const theme = site.activeThemeId
      ? await prisma.theme.findUnique({ where: { id: site.activeThemeId } })
      : null;

    return {
      ...site,
      theme,
    };
  }

  async createSite(data: {
    name: string;
    key: string;
    defaultLocale?: string;
    activeThemeId?: string;
    domain?: string;
  }) {
    const existing = await prisma.site.findUnique({ where: { key: data.key } });
    if (existing) {
      throw new BadRequestException(`Site with key "${data.key}" already exists`);
    }

    let themeId = data.activeThemeId;
    if (!themeId) {
      const defaultTheme = await prisma.theme.findFirst({
        where: { slug: 'sapphire-corporate' },
      });
      themeId = defaultTheme?.id;
    }

    const site = await prisma.site.create({
      data: {
        name: data.name,
        key: data.key,
        defaultLocale: data.defaultLocale || 'en',
        locales: [data.defaultLocale || 'en'],
        activeThemeId: themeId,
        settings: {
          create: {
            general: { name: data.name },
            contact: {},
            social: [],
            header: { variant: 'classic', sticky: true },
            footer: { variant: 'columns-4' },
            floating: { showWhatsapp: true, showBackToTop: true, cookieConsent: true },
            integrations: {},
            scripts: {},
            seo: { titleTemplate: `%s | ${data.name}` },
            mail: {},
            media: {},
            cookie: {},
          },
        },
      },
    });

    // Add initial primary domain if provided
    if (data.domain) {
      await this.addDomain(site.id, data.domain, true);
    }

    return this.getSite(site.id);
  }

  async updateSite(
    id: string,
    data: {
      name?: string;
      activeThemeId?: string;
      maintenance?: boolean;
      defaultLocale?: string;
    },
  ) {
    await this.getSite(id);
    await prisma.site.update({
      where: { id },
      data,
    });
    return this.getSite(id);
  }

  async deleteSite(id: string) {
    const totalSites = await prisma.site.count();
    if (totalSites <= 1) {
      throw new BadRequestException('Cannot delete the last remaining site in the system');
    }

    await this.getSite(id);
    await prisma.site.delete({ where: { id } });
    return { success: true };
  }

  // =========================================================================
  // DOMAIN MANAGEMENT
  // =========================================================================

  async addDomain(siteId: string, rawHost: string, isPrimary?: boolean) {
    const host = (rawHost.split(':')[0] || '').toLowerCase().trim();
    if (!host) throw new BadRequestException('Invalid domain hostname');

    const existing = await prisma.domain.findUnique({ where: { host } });
    if (existing) {
      throw new BadRequestException(`Domain "${host}" is already mapped to site ${existing.siteId}`);
    }

    if (isPrimary) {
      // Demote current primary domain for this site
      await prisma.domain.updateMany({
        where: { siteId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const domain = await prisma.domain.create({
      data: {
        siteId,
        host,
        isPrimary: Boolean(isPrimary),
        redirectToPrimary: !isPrimary,
        verified: true, // auto-verified in dev/internal
      },
    });

    return domain;
  }

  async removeDomain(siteId: string, domainId: string) {
    const domain = await prisma.domain.findFirst({
      where: { id: domainId, siteId },
    });
    if (!domain) throw new NotFoundException('Domain not found');

    const domainCount = await prisma.domain.count({ where: { siteId } });
    if (domainCount <= 1) {
      throw new BadRequestException('Cannot delete the only domain attached to a site');
    }

    await prisma.domain.delete({ where: { id: domainId } });
    return { success: true };
  }

  async setPrimaryDomain(siteId: string, domainId: string) {
    await this.getSite(siteId);

    // Demote current primary
    await prisma.domain.updateMany({
      where: { siteId, isPrimary: true },
      data: { isPrimary: false, redirectToPrimary: true },
    });

    // Promote new primary
    return prisma.domain.update({
      where: { id: domainId },
      data: { isPrimary: true, redirectToPrimary: false },
    });
  }

  // =========================================================================
  // SITE CLONER (PHASE 8 ACCEPTANCE REQUIREMENT)
  // =========================================================================

  async cloneSite(
    sourceSiteId: string,
    input: {
      name: string;
      key: string;
      domain: string;
      themeId?: string;
      copyContent?: boolean;
    },
  ) {
    const sourceSite = await prisma.site.findUnique({
      where: { id: sourceSiteId },
      include: {
        settings: true,
        menus: true,
      },
    });

    if (!sourceSite) {
      throw new NotFoundException(`Source site ${sourceSiteId} not found`);
    }

    const key = input.key.trim().toLowerCase();
    const existingKey = await prisma.site.findUnique({ where: { key } });
    if (existingKey) {
      throw new BadRequestException(`Site with key "${key}" already exists`);
    }

    const cleanHost = (input.domain.split(':')[0] || '').toLowerCase().trim();
    const existingDomain = await prisma.domain.findUnique({ where: { host: cleanHost } });
    if (existingDomain) {
      throw new BadRequestException(`Domain "${cleanHost}" is already mapped`);
    }

    // 1. Create new Site
    const newSite = await prisma.site.create({
      data: {
        name: input.name,
        key,
        defaultLocale: sourceSite.defaultLocale,
        locales: sourceSite.locales,
        activeThemeId: input.themeId || sourceSite.activeThemeId,
        maintenance: false,
      },
    });

    // 2. Add Primary Domain
    await prisma.domain.create({
      data: {
        siteId: newSite.id,
        host: cleanHost,
        isPrimary: true,
        redirectToPrimary: false,
        verified: true,
      },
    });

    // 3. Clone Settings
    if (sourceSite.settings) {
      const s = sourceSite.settings;
      await prisma.siteSetting.create({
        data: {
          siteId: newSite.id,
          general: { ...((s.general as object) || {}), name: input.name },
          contact: s.contact as any,
          social: s.social as any,
          header: s.header as any,
          footer: s.footer as any,
          floating: s.floating as any,
          integrations: s.integrations as any,
          scripts: s.scripts as any,
          seo: {
            ...((s.seo as object) || {}),
            titleTemplate: `%s | ${input.name}`,
          },
          mail: s.mail as any,
          media: s.media as any,
          cookie: s.cookie as any,
        },
      });
    }

    // 4. Clone Menus
    for (const menu of sourceSite.menus) {
      await prisma.menu.create({
        data: {
          siteId: newSite.id,
          name: menu.name,
          key: menu.key,
          items: menu.items as any,
        },
      });
    }

    // 5. Clone Content (Pages, Services, Projects, Posts, FAQs, etc.) if requested
    if (input.copyContent !== false) {
      // Clone Pages
      const pages = await prisma.page.findMany({
        where: { siteId: sourceSiteId, deletedAt: null },
      });
      for (const p of pages) {
        await prisma.page.create({
          data: {
            siteId: newSite.id,
            title: p.title,
            slug: p.slug,
            locale: p.locale,
            isHomepage: p.isHomepage,
            status: p.status,
            publishedAt: p.publishedAt,
            sections: p.sections as any,
            seo: p.seo as any,
          },
        });
      }

      // Clone Services
      const services = await prisma.service.findMany({
        where: { siteId: sourceSiteId, deletedAt: null },
      });
      for (const s of services) {
        await prisma.service.create({
          data: {
            siteId: newSite.id,
            title: s.title,
            slug: s.slug,
            excerpt: s.excerpt,
            body: s.body as any,
            features: s.features as any,
            icon: s.icon,
            status: s.status,
            publishedAt: s.publishedAt,
            sortOrder: s.sortOrder,
            seo: s.seo as any,
          },
        });
      }

      // Clone Projects
      const projects = await prisma.project.findMany({
        where: { siteId: sourceSiteId, deletedAt: null },
      });
      for (const pr of projects) {
        await prisma.project.create({
          data: {
            siteId: newSite.id,
            title: pr.title,
            slug: pr.slug,
            client: pr.client,
            excerpt: pr.excerpt,
            challenge: pr.challenge as any,
            solution: pr.solution as any,
            results: pr.results as any,
            metrics: pr.metrics as any,
            featured: pr.featured,
            status: pr.status,
            publishedAt: pr.publishedAt,
            sortOrder: pr.sortOrder,
            seo: pr.seo as any,
          },
        });
      }

      // Clone Posts
      const posts = await prisma.post.findMany({
        where: { siteId: sourceSiteId, deletedAt: null },
      });
      for (const post of posts) {
        await prisma.post.create({
          data: {
            siteId: newSite.id,
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt,
            body: post.body as any,
            tldr: post.tldr,
            readingTime: post.readingTime,
            featured: post.featured,
            status: post.status,
            publishedAt: post.publishedAt,
            seo: post.seo as any,
          },
        });
      }

      // Clone FAQs
      const faqs = await prisma.faq.findMany({
        where: { siteId: sourceSiteId },
      });
      for (const f of faqs) {
        await prisma.faq.create({
          data: {
            siteId: newSite.id,
            question: f.question,
            answer: f.answer as any,
            group: f.group,
            sortOrder: f.sortOrder,
          },
        });
      }

      // Clone Forms
      const forms = await prisma.form.findMany({
        where: { siteId: sourceSiteId },
      });
      for (const frm of forms) {
        await prisma.form.create({
          data: {
            siteId: newSite.id,
            name: frm.name,
            key: frm.key,
            fields: frm.fields as any,
            settings: frm.settings as any,
          },
        });
      }
    }

    return this.getSite(newSite.id);
  }

  // =========================================================================
  // CADDY ON-DEMAND TLS ASK ENDPOINT
  // =========================================================================

  async checkTlsAsk(rawDomain: string): Promise<boolean> {
    if (!rawDomain) return false;
    const cleanHost = (rawDomain.split(':')[0] || '').toLowerCase().trim();
    const domain = await prisma.domain.findUnique({
      where: { host: cleanHost },
    });

    return Boolean(domain);
  }
}
