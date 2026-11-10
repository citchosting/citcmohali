// apps/api/src/modules/seo/seo.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@citc/db';
import {
  GlobalSeoSettingsSchema,
  SeoAuditReport,
  SeoAuditIssue,
} from '@citc/shared';

@Injectable()
export class SeoService {
  /**
   * Helper to resolve site ID from hostname
   */
  async resolveSiteId(host: string): Promise<string> {
    const cleanHost = (host.split(':')[0] || 'localhost').toLowerCase();
    const domain = await prisma.domain.findUnique({
      where: { host: cleanHost },
    });
    if (domain) return domain.siteId;

    const mainSite = await prisma.site.findFirst({
      where: { key: 'citc-main' },
    });
    if (mainSite) return mainSite.id;

    const anySite = await prisma.site.findFirst({
      orderBy: { createdAt: 'asc' },
    });
    if (anySite) return anySite.id;

    throw new NotFoundException(`No site resolved for host: ${host}`);
  }

  // =========================================================================
  // 1. SEO AUDIT
  // =========================================================================

  async getSeoAudit(siteId: string): Promise<SeoAuditReport> {
    const [pages, services, posts, projects, media] = await Promise.all([
      prisma.page.findMany({
        where: { siteId, deletedAt: null, status: 'PUBLISHED' },
        select: { id: true, title: true, slug: true, seo: true },
      }),
      prisma.service.findMany({
        where: { siteId, deletedAt: null, status: 'PUBLISHED' },
        select: { id: true, title: true, slug: true, seo: true },
      }),
      prisma.post.findMany({
        where: { siteId, deletedAt: null, status: 'PUBLISHED' },
        select: { id: true, title: true, slug: true, seo: true },
      }),
      prisma.project.findMany({
        where: { siteId, deletedAt: null, status: 'PUBLISHED' },
        select: { id: true, title: true, slug: true, seo: true },
      }),
      prisma.media.findMany({
        where: { siteId, kind: 'IMAGE', isPrivate: false },
        select: { id: true, fileName: true, alt: true },
      }),
    ]);

    const issues: SeoAuditIssue[] = [];
    const titlesSeen = new Map<string, { id: string; type: string }>();

    let missingMetaTitle = 0;
    let missingMetaDescription = 0;
    let duplicateTitles = 0;
    let noindexCount = 0;

    const auditEntity = (
      item: { id: string; title: string; slug: string; seo: any },
      type: 'page' | 'service' | 'post' | 'project',
    ) => {
      const seo = (item.seo || {}) as Record<string, any>;
      const metaTitle = (seo.metaTitle || item.title || '').trim();
      const metaDesc = (seo.metaDescription || '').trim();

      if (seo.noindex) {
        noindexCount++;
      }

      // Check title
      if (!metaTitle) {
        missingMetaTitle++;
        issues.push({
          entityType: type,
          id: item.id,
          title: item.title,
          slug: item.slug,
          severity: 'error',
          message: 'Missing meta title.',
        });
      } else if (metaTitle.length < 25) {
        issues.push({
          entityType: type,
          id: item.id,
          title: item.title,
          slug: item.slug,
          severity: 'warning',
          message: `Meta title is too short (${metaTitle.length} chars). Recommended: 50–60 characters.`,
        });
      } else if (metaTitle.length > 70) {
        issues.push({
          entityType: type,
          id: item.id,
          title: item.title,
          slug: item.slug,
          severity: 'warning',
          message: `Meta title may truncate on Google SERP (${metaTitle.length} chars). Recommended: 50–60 characters.`,
        });
      }

      // Check duplicates
      if (metaTitle) {
        const lowerTitle = metaTitle.toLowerCase();
        if (titlesSeen.has(lowerTitle)) {
          duplicateTitles++;
          issues.push({
            entityType: type,
            id: item.id,
            title: item.title,
            slug: item.slug,
            severity: 'error',
            message: `Duplicate title detected. Matches another ${titlesSeen.get(lowerTitle)?.type}.`,
          });
        } else {
          titlesSeen.set(lowerTitle, { id: item.id, type });
        }
      }

      // Check description
      if (!metaDesc) {
        missingMetaDescription++;
        issues.push({
          entityType: type,
          id: item.id,
          title: item.title,
          slug: item.slug,
          severity: 'warning',
          message: 'Missing meta description. Search engines will generate fallback snippets.',
        });
      } else if (metaDesc.length < 70) {
        issues.push({
          entityType: type,
          id: item.id,
          title: item.title,
          slug: item.slug,
          severity: 'info',
          message: `Meta description is short (${metaDesc.length} chars). Recommended: 120–160 characters.`,
        });
      }
    };

    pages.forEach((p) => auditEntity(p, 'page'));
    services.forEach((s) => auditEntity(s, 'service'));
    posts.forEach((p) => auditEntity(p, 'post'));
    projects.forEach((pr) => auditEntity(pr, 'project'));

    // Check media alt texts
    let missingAltText = 0;
    for (const m of media) {
      if (!m.alt || m.alt.trim() === '') {
        missingAltText++;
        issues.push({
          entityType: 'media',
          id: m.id,
          title: m.fileName,
          severity: 'warning',
          message: `Image missing alt text: "${m.fileName}". Affects SEO and accessibility.`,
        });
      }
    }

    // Calculate score out of 100
    let score = 100;
    score -= missingMetaTitle * 8;
    score -= missingMetaDescription * 3;
    score -= duplicateTitles * 6;
    score -= Math.min(20, missingAltText * 2);
    score = Math.max(10, Math.min(100, score));

    return {
      score,
      totals: {
        pages: pages.length,
        services: services.length,
        posts: posts.length,
        projects: projects.length,
        media: media.length,
      },
      metrics: {
        missingMetaTitle,
        missingMetaDescription,
        duplicateTitles,
        missingAltText,
        noindexCount,
      },
      issues,
      generatedAt: new Date().toISOString(),
    };
  }

  // =========================================================================
  // 2. SEO SETTINGS
  // =========================================================================

  async getSeoSettings(siteId: string) {
    const setting = await prisma.siteSetting.findUnique({
      where: { siteId },
    });

    const defaults = GlobalSeoSettingsSchema.parse({});
    if (!setting || !setting.seo) {
      return defaults;
    }

    return {
      ...defaults,
      ...(setting.seo as Record<string, any>),
    };
  }

  async updateSeoSettings(siteId: string, input: any) {
    const current = await this.getSeoSettings(siteId);
    const updated = {
      ...current,
      ...input,
    };

    await prisma.siteSetting.upsert({
      where: { siteId },
      update: { seo: updated },
      create: {
        siteId,
        general: {},
        contact: {},
        social: [],
        header: {},
        footer: {},
        floating: {},
        integrations: {},
        scripts: {},
        seo: updated,
        mail: {},
        media: {},
        cookie: {},
      },
    });

    return updated;
  }

  // =========================================================================
  // 3. SITEMAP DATA (PUBLIC)
  // =========================================================================

  async getSitemapData(host: string) {
    const cleanHost = (host.split(':')[0] || 'localhost').toLowerCase();
    const siteId = await this.resolveSiteId(cleanHost);

    // Check if domain is primary
    const domain = await prisma.domain.findUnique({
      where: { host: cleanHost },
    });
    const isPrimary = domain ? domain.isPrimary : true;

    const [pages, services, projects, posts, jobs] = await Promise.all([
      prisma.page.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        select: { slug: true, isHomepage: true, updatedAt: true, seo: true },
      }),
      prisma.service.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        select: { slug: true, updatedAt: true, seo: true },
      }),
      prisma.project.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        select: { slug: true, updatedAt: true, seo: true },
      }),
      prisma.post.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        select: { slug: true, updatedAt: true, seo: true },
      }),
      prisma.job.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    const isIndexable = (seo: any) => !(seo && seo.noindex === true);

    const items: Array<{
      path: string;
      lastmod: string;
      changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';
      priority: number;
    }> = [];

    // Pages
    for (const page of pages) {
      if (!isIndexable(page.seo)) continue;
      const isHome = page.isHomepage || page.slug === 'home';
      items.push({
        path: isHome ? '/' : `/${page.slug}`,
        lastmod: page.updatedAt.toISOString(),
        changefreq: isHome ? 'daily' : 'weekly',
        priority: isHome ? 1.0 : 0.8,
      });
    }

    // Services
    for (const service of services) {
      if (!isIndexable(service.seo)) continue;
      items.push({
        path: `/services/${service.slug}`,
        lastmod: service.updatedAt.toISOString(),
        changefreq: 'weekly',
        priority: 0.8,
      });
    }

    // Projects
    for (const project of projects) {
      if (!isIndexable(project.seo)) continue;
      items.push({
        path: `/case-studies/${project.slug}`,
        lastmod: project.updatedAt.toISOString(),
        changefreq: 'monthly',
        priority: 0.7,
      });
    }

    // Posts
    for (const post of posts) {
      if (!isIndexable(post.seo)) continue;
      items.push({
        path: `/blog/${post.slug}`,
        lastmod: post.updatedAt.toISOString(),
        changefreq: 'weekly',
        priority: 0.7,
      });
    }

    // Jobs
    for (const job of jobs) {
      items.push({
        path: `/careers/${job.slug}`,
        lastmod: job.updatedAt.toISOString(),
        changefreq: 'weekly',
        priority: 0.6,
      });
    }

    return {
      siteId,
      host: cleanHost,
      isPrimary,
      items,
    };
  }

  // =========================================================================
  // 4. LLMS.TXT AND LLMS-FULL.TXT DATA (GEO)
  // =========================================================================

  async getLlmsData(host: string) {
    const cleanHost = (host.split(':')[0] || 'localhost').toLowerCase();
    const siteId = await this.resolveSiteId(cleanHost);

    const site = await prisma.site.findUnique({
      where: { id: siteId },
      include: {
        settings: true,
      },
    });

    const [services, industries, projects, posts, faqs] = await Promise.all([
      prisma.service.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        orderBy: { sortOrder: 'asc' },
        select: { title: true, slug: true, excerpt: true },
      }),
      prisma.industry.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        orderBy: { sortOrder: 'asc' },
        select: { title: true, slug: true, excerpt: true },
      }),
      prisma.project.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        orderBy: { sortOrder: 'asc' },
        select: { title: true, slug: true, excerpt: true, client: true },
      }),
      prisma.post.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null },
        orderBy: { publishedAt: 'desc' },
        take: 10,
        select: { title: true, slug: true, excerpt: true, tldr: true },
      }),
      prisma.faq.findMany({
        where: { siteId },
        take: 8,
        select: { question: true, answer: true },
      }),
    ]);

    const siteName = site?.name || 'CITC – The Hub of IT';
    const baseUrl = `https://${cleanHost}`;

    // 1. Generate /llms.txt content (Standard llmstxt.org specification)
    let llmsTxt = `# ${siteName}\n\n`;
    llmsTxt += `> CITC – The Hub of IT is an enterprise digital transformation, cloud architecture, and AI engineering consulting company.\n\n`;

    llmsTxt += `## Services\n`;
    for (const s of services) {
      llmsTxt += `- [${s.title}](${baseUrl}/services/${s.slug}): ${s.excerpt || 'Enterprise engineering and technology consulting.'}\n`;
    }
    llmsTxt += `\n`;

    if (industries.length > 0) {
      llmsTxt += `## Industries\n`;
      for (const ind of industries) {
        llmsTxt += `- [${ind.title}](${baseUrl}/industries/${ind.slug}): ${ind.excerpt || 'Specialized domain engineering.'}\n`;
      }
      llmsTxt += `\n`;
    }

    if (projects.length > 0) {
      llmsTxt += `## Case Studies\n`;
      for (const pr of projects) {
        llmsTxt += `- [${pr.title}](${baseUrl}/case-studies/${pr.slug}): ${pr.excerpt || 'Client transformation case study.'}\n`;
      }
      llmsTxt += `\n`;
    }

    if (posts.length > 0) {
      llmsTxt += `## Engineering Insights & Blog\n`;
      for (const p of posts) {
        llmsTxt += `- [${p.title}](${baseUrl}/blog/${p.slug}): ${p.tldr || p.excerpt || 'Technical analysis and architecture insights.'}\n`;
      }
      llmsTxt += `\n`;
    }

    llmsTxt += `## Corporate Information\n`;
    llmsTxt += `- [About CITC](${baseUrl}/about): Company history, leadership, vision, and ISO certifications.\n`;
    llmsTxt += `- [Careers](${baseUrl}/careers): Engineering open positions and culture.\n`;
    llmsTxt += `- [Contact & RFP](${baseUrl}/contact): Direct consultation, headquarters in Mohali, and enterprise inquiry.\n`;

    // 2. Generate /llms-full.txt (Comprehensive knowledge dump)
    let llmsFullTxt = `# ${siteName} — Full AI Knowledge Base\n\n`;
    llmsFullTxt += `Headquarters: CITC Tower, Sector 74, Mohali, Punjab 160071, India\n`;
    llmsFullTxt += `Email: contact@citc.in | Phone: +91 172 500 0000 | Website: ${baseUrl}\n\n`;
    llmsFullTxt += `CITC is an ISO 9001:2015 certified software development and cloud engineering firm.\n\n`;

    llmsFullTxt += `## Core Capabilities & Services\n\n`;
    for (const s of services) {
      llmsFullTxt += `### ${s.title}\n`;
      llmsFullTxt += `URL: ${baseUrl}/services/${s.slug}\n`;
      llmsFullTxt += `Overview: ${s.excerpt || 'Full-lifecycle enterprise delivery.'}\n\n`;
    }

    if (faqs.length > 0) {
      llmsFullTxt += `## Frequently Answered Questions\n\n`;
      for (const f of faqs) {
        const textAnswer = typeof f.answer === 'string' ? f.answer : JSON.stringify(f.answer);
        llmsFullTxt += `**Q: ${f.question}**\n`;
        llmsFullTxt += `A: ${textAnswer}\n\n`;
      }
    }

    return {
      siteId,
      siteName,
      llmsTxt,
      llmsFullTxt,
    };
  }

  // =========================================================================
  // 5. ROBOTS.TXT CONFIGURATION
  // =========================================================================

  async getRobotsConfig(host: string) {
    const cleanHost = (host.split(':')[0] || 'localhost').toLowerCase();
    const siteId = await this.resolveSiteId(cleanHost);

    const domain = await prisma.domain.findUnique({
      where: { host: cleanHost },
    });

    const isPrimary = domain ? domain.isPrimary : cleanHost.includes('localhost') || cleanHost === 'citc.in';
    const seoSettings = await this.getSeoSettings(siteId);

    // Normalize AI crawlers keys to canonical casing
    const canonicalBotMap: Record<string, string> = {
      gptbot: 'GPTBot',
      claudebot: 'ClaudeBot',
      perplexitybot: 'PerplexityBot',
      'oai-searchbot': 'OAI-SearchBot',
      oaisearchbot: 'OAI-SearchBot',
      'chatgpt-user': 'ChatGPT-User',
      chatgptuser: 'ChatGPT-User',
      'claude-searchbot': 'Claude-SearchBot',
      claudesearchbot: 'Claude-SearchBot',
      'google-extended': 'Google-Extended',
      googleextended: 'Google-Extended',
      'applebot-extended': 'Applebot-Extended',
      applebotextended: 'Applebot-Extended',
      ccbot: 'CCBot',
      bytespider: 'Bytespider',
    };

    const normalizedAiCrawlers: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(seoSettings.aiCrawlers || {})) {
      const canonicalName = canonicalBotMap[k.toLowerCase()] || k;
      normalizedAiCrawlers[canonicalName] = Boolean(v);
    }

    return {
      isPrimary,
      disallowAll: !isPrimary,
      aiCrawlers: normalizedAiCrawlers,
      customRules: seoSettings.robotsTxtCustom || '',
      sitemapUrl: isPrimary ? `https://${cleanHost}/sitemap.xml` : undefined,
    };
  }
}
