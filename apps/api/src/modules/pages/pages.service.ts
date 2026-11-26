// apps/api/src/modules/pages/pages.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { prisma, Prisma } from '@citc/db';
import { RevalidateService } from '../revalidate/revalidate.service.js';
import { SECTION_DEFINITIONS, type SectionInstance } from '@citc/shared';
import crypto from 'crypto';
import { loadConfig } from '@citc/config';

interface ResolvePageOptions {
  previewToken?: string;
}

@Injectable()
export class PagesService {
  private readonly logger = new Logger(PagesService.name);

  constructor(private readonly revalidateService: RevalidateService) {}

  // 1. List pages for active site
  async listPages(siteId: string, query: { status?: string; locale?: string }) {
    const where: Prisma.PageWhereInput = {
      siteId,
      deletedAt: null,
    };
    if (query.status) {
      where.status = query.status as Prisma.EnumContentStatusFilter;
    }
    if (query.locale) {
      where.locale = query.locale;
    }

    return prisma.page.findMany({
      where,
      orderBy: [{ isHomepage: 'desc' }, { sortOrder: 'asc' }, { updatedAt: 'desc' }],
      select: {
        id: true,
        title: true,
        slug: true,
        isHomepage: true,
        status: true,
        locale: true,
        publishedAt: true,
        scheduledAt: true,
        updatedAt: true,
        _count: {
          select: { revisions: true },
        },
      },
    });
  }

  // 2. Get single page with full draft and published sections
  async getPageById(siteId: string, id: string) {
    const page = await prisma.page.findFirst({
      where: { id, siteId, deletedAt: null },
      include: {
        revisions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!page) throw new NotFoundException('Page not found');
    return {
      ...page,
      siteUrl: loadConfig().SITE_URL,
    };
  }

  // 3. Create a new page
  async createPage(
    siteId: string,
    userId: string,
    dto: {
      title: string;
      slug: string;
      isHomepage?: boolean;
      template?: string;
      locale?: string;
    },
  ) {
    const cleanSlug = dto.isHomepage
      ? ''
      : dto.slug.toLowerCase().replace(/[^a-z0-9-/]/g, '-').replace(/^-+|-+$/g, '');

    // Check slug uniqueness
    const existing = await prisma.page.findUnique({
      where: {
        siteId_slug_locale: {
          siteId,
          slug: cleanSlug,
          locale: dto.locale || 'en',
        },
      },
    });

    if (existing && !existing.deletedAt) {
      throw new BadRequestException(`A page with slug "${cleanSlug}" already exists.`);
    }

    const createSectionInstance = (type: keyof typeof SECTION_DEFINITIONS, variant?: string) => {
      const def = SECTION_DEFINITIONS[type];
      return {
        id: `sec_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        variant: variant || def?.variants?.[0]?.id || 'default',
        enabled: true,
        content: def?.defaultContent || {},
        settings: def?.defaultSettings || {},
      };
    };

    let defaultSections: any[] = [];
    const tpl = dto.template || 'default';
    if (tpl === 'blank') {
      defaultSections = [];
    } else if (tpl === 'landing') {
      defaultSections = [
        createSectionInstance('hero', 'split-left'),
        createSectionInstance('stats'),
        createSectionInstance('features', 'grid'),
        createSectionInstance('testimonials'),
        createSectionInstance('cta-banner', 'gradient'),
      ];
    } else if (tpl === 'service-detail') {
      defaultSections = [
        createSectionInstance('hero', 'centered'),
        createSectionInstance('features', 'grid'),
        createSectionInstance('process'),
        createSectionInstance('portfolio'),
        createSectionInstance('faq'),
        createSectionInstance('cta-banner', 'gradient'),
      ];
    } else if (tpl === 'case-study') {
      defaultSections = [
        createSectionInstance('hero', 'centered'),
        createSectionInstance('features', 'grid'),
        createSectionInstance('testimonials'),
        createSectionInstance('portfolio'),
        createSectionInstance('cta-banner', 'gradient'),
      ];
    } else if (tpl === 'contact') {
      defaultSections = [
        createSectionInstance('hero', 'centered'),
        createSectionInstance('contact'),
        createSectionInstance('map'),
        createSectionInstance('faq'),
      ];
    } else {
      defaultSections = [
        createSectionInstance('hero', 'split-left'),
        createSectionInstance('features', 'grid'),
        createSectionInstance('cta-banner', 'gradient'),
      ];
    }

    const page = await prisma.page.create({
      data: {
        siteId,
        title: dto.title,
        slug: cleanSlug,
        isHomepage: dto.isHomepage ?? false,
        template: dto.template || 'default',
        locale: dto.locale || 'en',
        status: 'DRAFT',
        sections: defaultSections as unknown as Prisma.InputJsonValue,
        draft: defaultSections as unknown as Prisma.InputJsonValue,
        createdById: userId,
        updatedById: userId,
      },
    });

    return page;
  }

  // 4. Update page draft / settings
  async updatePage(
    siteId: string,
    id: string,
    userId: string,
    dto: {
      title?: string;
      slug?: string;
      template?: string;
      draft?: unknown;
      seo?: unknown;
      version?: number;
    },
  ) {
    const page = await this.getPageById(siteId, id);

    if (dto.version !== undefined && dto.version !== page.version) {
      throw new ConflictException({
        message: 'Page was modified in another tab or session.',
        serverVersion: page.version,
        serverDraft: page.draft,
      });
    }

    const updateData: Prisma.PageUpdateInput = {
      updatedById: userId,
      version: { increment: 1 },
    };

    if (dto.title) updateData.title = dto.title;
    if (dto.template) updateData.template = dto.template;
    if (dto.draft !== undefined) updateData.draft = dto.draft as Prisma.InputJsonValue;
    if (dto.seo !== undefined) updateData.seo = dto.seo as Prisma.InputJsonValue;

    if (dto.slug !== undefined && !page.isHomepage) {
      const cleanSlug = dto.slug.toLowerCase().replace(/[^a-z0-9-/]/g, '-').replace(/^-+|-+$/g, '');
      updateData.slug = cleanSlug;
    }

    return prisma.page.update({
      where: { id: page.id },
      data: updateData,
    });
  }

  // 5. Delete page (soft delete)
  async deletePage(siteId: string, id: string) {
    const page = await this.getPageById(siteId, id);
    if (page.isHomepage) {
      throw new BadRequestException('Cannot delete the homepage.');
    }

    return prisma.page.update({
      where: { id: page.id },
      data: { deletedAt: new Date() },
    });
  }

  // 6. Publish page
  async publishPage(siteId: string, id: string, userId: string) {
    const page = await this.getPageById(siteId, id);
    const draftSections = (page.draft as unknown[]) || [];

    if (draftSections.length === 0) {
      throw new BadRequestException('Cannot publish an empty page without sections.');
    }

    // Create a historical PageRevision snapshot before publishing
    await prisma.pageRevision.create({
      data: {
        pageId: page.id,
        createdById: userId,
        snapshot: draftSections as Prisma.InputJsonValue,
        note: `Published on ${new Date().toISOString()}`,
      },
    });

    const updated = await prisma.page.update({
      where: { id: page.id },
      data: {
        sections: draftSections as Prisma.InputJsonValue,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        scheduledAt: null,
        updatedById: userId,
      },
    });

    // Revalidate live web cache tags
    const slugTag = page.slug === '' ? 'page:home' : `page:${page.slug}`;
    await this.revalidateService.revalidateTags([`site:${siteId}`, slugTag]);

    return updated;
  }

  // 7. Schedule page publishing
  async schedulePage(siteId: string, id: string, userId: string, scheduledAt: Date) {
    const page = await this.getPageById(siteId, id);

    return prisma.page.update({
      where: { id: page.id },
      data: {
        status: 'SCHEDULED',
        scheduledAt,
        updatedById: userId,
      },
    });
  }

  // 8. Revisions: List & Restore
  async listRevisions(siteId: string, pageId: string) {
    await this.getPageById(siteId, pageId);

    return prisma.pageRevision.findMany({
      where: { pageId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async restoreRevision(siteId: string, pageId: string, revisionId: string, userId: string) {
    const page = await this.getPageById(siteId, pageId);
    const revision = await prisma.pageRevision.findFirst({
      where: { id: revisionId, pageId: page.id },
    });

    if (!revision) throw new NotFoundException('Revision not found');

    // Restore snapshot into draft
    return prisma.page.update({
      where: { id: page.id },
      data: {
        draft: revision.snapshot as Prisma.InputJsonValue,
        updatedById: userId,
      },
    });
  }

  // 9. Reusable Templates & Saved Sections
  async listTemplates(siteId: string) {
    return prisma.pageTemplate.findMany({
      where: {
        OR: [{ siteId: null }, { siteId }],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTemplate(siteId: string, dto: { name: string; sections: unknown; thumbnailId?: string }) {
    return prisma.pageTemplate.create({
      data: {
        siteId,
        name: dto.name,
        sections: dto.sections as Prisma.InputJsonValue,
        thumbnailId: dto.thumbnailId,
      },
    });
  }

  async listSavedSections(siteId: string) {
    return prisma.savedSection.findMany({
      where: {
        OR: [{ siteId: null }, { siteId }],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSavedSection(siteId: string, dto: { name: string; section: unknown }) {
    return prisma.savedSection.create({
      data: {
        siteId,
        name: dto.name,
        section: dto.section as Prisma.InputJsonValue,
      },
    });
  }

  // 10. Generate signed draft preview token
  generatePreviewToken(siteId: string, pageId: string): string {
    const config = loadConfig();
    const payload = `${siteId}:${pageId}:${Date.now() + 3600 * 1000}`; // 1 hour expiry
    const signature = crypto
      .createHmac('sha256', config.JWT_ACCESS_SECRET)
      .update(payload)
      .digest('hex');
    return Buffer.from(`${payload}:${signature}`).toString('base64url');
  }

  verifyPreviewToken(token: string): { siteId: string; pageId: string } | null {
    try {
      const decoded = Buffer.from(token, 'base64url').toString('utf-8');
      const [siteId, pageId, expiryStr, signature] = decoded.split(':');
      if (!siteId || !pageId || !expiryStr || !signature) return null;

      const expiry = parseInt(expiryStr, 10);
      if (Date.now() > expiry) return null;

      const config = loadConfig();
      const payload = `${siteId}:${pageId}:${expiryStr}`;
      const expectedSignature = crypto
        .createHmac('sha256', config.JWT_ACCESS_SECRET)
        .update(payload)
        .digest('hex');

      if (signature !== expectedSignature) return null;
      return { siteId, pageId };
    } catch {
      return null;
    }
  }

  // 11. Public Page Resolution & Dynamic Server-Side Collection Hydration
  async getPublicPage(host: string, slug: string, options: ResolvePageOptions = {}) {
    const normalizedHost = host.toLowerCase().split(':')[0]?.trim() || 'localhost';

    // 1. Resolve site by host
    const domain = await prisma.domain.findUnique({
      where: { host: normalizedHost },
    });
    let siteId: string | undefined = domain?.siteId;

    if (!siteId) {
      if (normalizedHost.includes('site2')) {
        const demo2 = await prisma.site.findUnique({ where: { key: 'citc-demo2' } });
        if (demo2) siteId = demo2.id;
      } else {
        const main =
          (await prisma.site.findFirst({ where: { key: 'main' } })) ||
          (await prisma.site.findFirst({ where: { key: 'citc-main' } })) ||
          (await prisma.site.findFirst());
        if (main) siteId = main.id;
      }
    }

    if (!siteId) throw new NotFoundException('Site not found for host');

    const cleanSlug = slug === 'home' || slug === '/' ? '' : slug.replace(/^\/+|\/+$/g, '');

    // 2. Fetch page record
    const page = await prisma.page.findFirst({
      where: {
        siteId,
        slug: cleanSlug,
        deletedAt: null,
      },
    });

    if (!page) throw new NotFoundException(`Page not found: /${cleanSlug}`);

    // Check draft preview mode
    let isPreview = false;
    if (options.previewToken) {
      const verified = this.verifyPreviewToken(options.previewToken);
      if (verified && verified.pageId === page.id && verified.siteId === siteId) {
        isPreview = true;
      }
    }

    if (!isPreview && page.status !== 'PUBLISHED') {
      throw new NotFoundException(`Page is not published: /${cleanSlug}`);
    }

    // 3. Extract sections: use draft if preview, else published sections
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawSections = (isPreview ? page.draft || page.sections : page.sections) as unknown as SectionInstance<Record<string, any>>[];
    const sections = Array.isArray(rawSections) ? rawSections : [];

    // 4. Server-Side Collection Hydration
    // Enrich sections with live collection data from database
    const hydratedSections = await Promise.all(
      sections.map(async (sec) => {
        if (!sec.enabled) return sec;

        try {
          switch (sec.type) {
            case 'services-grid': {
              const services = await prisma.service.findMany({
                where: { siteId },
                orderBy: { sortOrder: 'asc' },
                take: sec.content?.source?.limit || 6,
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  excerpt: true,
                  icon: true,
                },
              });
              return {
                ...sec,
                resolvedData: services.map((s) => ({
                  ...s,
                  url: `/services/${s.slug}`,
                })),
              };
            }

            case 'portfolio': {
              const projects = await prisma.project.findMany({
                where: { siteId },
                orderBy: { sortOrder: 'asc' },
                take: sec.content?.source?.limit || 6,
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  client: true,
                  excerpt: true,
                },
              });
              return {
                ...sec,
                resolvedData: projects.map((p) => ({
                  ...p,
                  url: `/projects/${p.slug}`,
                })),
              };
            }

            case 'blog-latest': {
              const posts = await prisma.post.findMany({
                where: { siteId, status: 'PUBLISHED' },
                orderBy: { publishedAt: 'desc' },
                take: sec.content?.source?.limit || 3,
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  excerpt: true,
                  readingTime: true,
                  publishedAt: true,
                },
              });
              return {
                ...sec,
                resolvedData: posts.map((p) => ({
                  ...p,
                  url: `/posts/${p.slug}`,
                  readTime: `${p.readingTime || 5} min read`,
                })),
              };
            }

            case 'testimonials': {
              const testimonials = await prisma.testimonial.findMany({
                where: { siteId },
                take: sec.content?.source?.limit || 6,
              });
              return {
                ...sec,
                resolvedData: testimonials,
              };
            }

            case 'team': {
              const members = await prisma.teamMember.findMany({
                where: { siteId },
                take: sec.content?.source?.limit || 8,
              });
              return {
                ...sec,
                resolvedData: members,
              };
            }

            case 'faq': {
              const faqs = await prisma.faq.findMany({
                where: { siteId },
                take: sec.content?.source?.limit || 10,
              });
              return {
                ...sec,
                resolvedData: faqs,
              };
            }

            case 'pricing': {
              const plans = await prisma.pricingPlan.findMany({
                where: { siteId },
                orderBy: { price: 'asc' },
                take: sec.content?.source?.limit || 4,
              });
              return {
                ...sec,
                resolvedData: plans,
              };
            }

            case 'industries': {
              const industries = await prisma.industry.findMany({
                where: { siteId },
                take: sec.content?.source?.limit || 6,
              });
              return {
                ...sec,
                resolvedData: industries.map((ind) => ({
                  ...ind,
                  url: `/industries/${ind.slug}`,
                })),
              };
            }

            case 'logo-strip': {
              const clients = await prisma.client.findMany({
                where: { siteId },
                take: sec.content?.source?.limit || 12,
              });
              return {
                ...sec,
                resolvedData: clients,
              };
            }

            default:
              return sec;
          }
        } catch (err: unknown) {
          this.logger.warn(`Failed to resolve source for section ${sec.type}: ${String(err)}`);
          return sec;
        }
      }),
    );

    return {
      page: {
        id: page.id,
        title: page.title,
        slug: page.slug,
        isHomepage: page.isHomepage,
        template: page.template,
        status: page.status,
        seo: page.seo,
        sections: hydratedSections,
        isPreview,
      },
    };
  }
}
