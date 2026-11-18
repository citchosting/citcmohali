// apps/api/src/modules/collections/collections.service.ts
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { prisma, Prisma } from '@citc/db';
import { RevalidateService } from '../revalidate/revalidate.service.js';

@Injectable()
export class CollectionsService {
  private readonly logger = new Logger(CollectionsService.name);

  constructor(private readonly revalidateService: RevalidateService) {}

  private async triggerRevalidation(siteId: string, tags: string[]) {
    try {
      await this.revalidateService.revalidateTags(tags);
    } catch (err: unknown) {
      this.logger.warn(`Background revalidation failed: ${String(err)}`);
    }
  }

  // =========================================================================
  // 1. SERVICES
  // =========================================================================
  async listServices(siteId: string, query: { status?: string; search?: string }) {
    const where: Prisma.ServiceWhereInput = {
      siteId,
      deletedAt: null,
    };
    if (query.status) where.status = query.status as Prisma.EnumContentStatusFilter;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { excerpt: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    return prisma.service.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getService(siteId: string, id: string) {
    const item = await prisma.service.findFirst({
      where: { id, siteId, deletedAt: null },
    });
    if (!item) throw new NotFoundException(`Service ${id} not found`);
    return item;
  }

  async createService(siteId: string, userId: string, data: Prisma.ServiceCreateInput) {
    const created = await prisma.service.create({
      data: {
        ...data,
        site: { connect: { id: siteId } },
        createdById: userId,
        updatedById: userId,
      },
    });
    await this.triggerRevalidation(siteId, ['services', `service:${created.slug}`]);
    return created;
  }

  async updateService(siteId: string, id: string, userId: string, data: Prisma.ServiceUpdateInput) {
    await this.getService(siteId, id);
    const updated = await prisma.service.update({
      where: { id },
      data: {
        ...data,
        updatedById: userId,
      },
    });
    await this.triggerRevalidation(siteId, ['services', `service:${updated.slug}`]);
    return updated;
  }

  async deleteService(siteId: string, id: string) {
    const item = await this.getService(siteId, id);
    await prisma.service.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.triggerRevalidation(siteId, ['services', `service:${item.slug}`]);
    return { success: true };
  }

  async duplicateService(siteId: string, id: string, userId: string) {
    const item = await this.getService(siteId, id);
    const newSlug = `${item.slug}-copy-${Date.now().toString().slice(-4)}`;
    const duplicated = await prisma.service.create({
      data: {
        siteId,
        locale: item.locale,
        title: `${item.title} (Copy)`,
        slug: newSlug,
        excerpt: item.excerpt,
        body: item.body as Prisma.InputJsonValue,
        icon: item.icon,
        coverId: item.coverId,
        features: item.features as Prisma.InputJsonValue,
        faqIds: item.faqIds,
        industryIds: item.industryIds,
        status: 'DRAFT',
        sortOrder: item.sortOrder + 1,
        createdById: userId,
        updatedById: userId,
      },
    });
    return duplicated;
  }

  // =========================================================================
  // 2. INDUSTRIES
  // =========================================================================
  async listIndustries(siteId: string, query: { status?: string }) {
    const where: Prisma.IndustryWhereInput = {
      siteId,
      deletedAt: null,
    };
    if (query.status) where.status = query.status as Prisma.EnumContentStatusFilter;
    return prisma.industry.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getIndustry(siteId: string, id: string) {
    const item = await prisma.industry.findFirst({
      where: { id, siteId, deletedAt: null },
    });
    if (!item) throw new NotFoundException(`Industry ${id} not found`);
    return item;
  }

  async createIndustry(siteId: string, userId: string, data: Prisma.IndustryCreateInput) {
    const created = await prisma.industry.create({
      data: {
        ...data,
        site: { connect: { id: siteId } },
        createdById: userId,
        updatedById: userId,
      },
    });
    await this.triggerRevalidation(siteId, ['industries', `industry:${created.slug}`]);
    return created;
  }

  async updateIndustry(siteId: string, id: string, userId: string, data: Prisma.IndustryUpdateInput) {
    await this.getIndustry(siteId, id);
    const updated = await prisma.industry.update({
      where: { id },
      data: { ...data, updatedById: userId },
    });
    await this.triggerRevalidation(siteId, ['industries', `industry:${updated.slug}`]);
    return updated;
  }

  async deleteIndustry(siteId: string, id: string) {
    const item = await this.getIndustry(siteId, id);
    await prisma.industry.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.triggerRevalidation(siteId, ['industries', `industry:${item.slug}`]);
    return { success: true };
  }

  // =========================================================================
  // 3. PROJECTS / PORTFOLIO
  // =========================================================================
  async listProjects(siteId: string, query: { status?: string; search?: string }) {
    const where: Prisma.ProjectWhereInput = {
      siteId,
      deletedAt: null,
    };
    if (query.status) where.status = query.status as Prisma.EnumContentStatusFilter;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { client: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    return prisma.project.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getProject(siteId: string, id: string) {
    const item = await prisma.project.findFirst({
      where: { id, siteId, deletedAt: null },
    });
    if (!item) throw new NotFoundException(`Project ${id} not found`);
    return item;
  }

  async createProject(siteId: string, userId: string, data: Prisma.ProjectCreateInput) {
    const raw = data as Record<string, unknown>;
    const featured = (raw.featured ?? raw.isFeatured ?? false) as boolean;
    const cleanData = { ...raw };
    delete cleanData.isFeatured;

    const created = await prisma.project.create({
      data: {
        ...cleanData,
        featured,
        site: { connect: { id: siteId } },
        createdById: userId,
        updatedById: userId,
      } as Prisma.ProjectCreateInput,
    });
    await this.triggerRevalidation(siteId, ['projects', `project:${created.slug}`]);
    return created;
  }

  async updateProject(siteId: string, id: string, userId: string, data: Prisma.ProjectUpdateInput) {
    await this.getProject(siteId, id);
    const raw = data as Record<string, unknown>;
    const cleanData = { ...raw };
    if (raw.isFeatured !== undefined && raw.featured === undefined) {
      cleanData.featured = raw.isFeatured;
    }
    delete cleanData.isFeatured;

    const updated = await prisma.project.update({
      where: { id },
      data: { ...cleanData, updatedById: userId } as Prisma.ProjectUpdateInput,
    });
    await this.triggerRevalidation(siteId, ['projects', `project:${updated.slug}`]);
    return updated;
  }

  async deleteProject(siteId: string, id: string) {
    const item = await this.getProject(siteId, id);
    await prisma.project.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.triggerRevalidation(siteId, ['projects', `project:${item.slug}`]);
    return { success: true };
  }

  // =========================================================================
  // 4. POSTS / BLOG
  // =========================================================================
  async listPosts(siteId: string, query: { status?: string; search?: string }) {
    const where: Prisma.PostWhereInput = {
      siteId,
      deletedAt: null,
    };
    if (query.status) where.status = query.status as Prisma.EnumContentStatusFilter;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { excerpt: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    return prisma.post.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
    });
  }

  async getPost(siteId: string, id: string) {
    const item = await prisma.post.findFirst({
      where: { id, siteId, deletedAt: null },
    });
    if (!item) throw new NotFoundException(`Post ${id} not found`);
    return item;
  }

  async createPost(siteId: string, userId: string, data: Prisma.PostCreateInput) {
    const created = await prisma.post.create({
      data: {
        ...data,
        site: { connect: { id: siteId } },
        createdById: userId,
        updatedById: userId,
      },
    });
    await this.triggerRevalidation(siteId, ['posts', `post:${created.slug}`]);
    return created;
  }

  async updatePost(siteId: string, id: string, userId: string, data: Prisma.PostUpdateInput) {
    await this.getPost(siteId, id);
    const updated = await prisma.post.update({
      where: { id },
      data: { ...data, updatedById: userId },
    });
    await this.triggerRevalidation(siteId, ['posts', `post:${updated.slug}`]);
    return updated;
  }

  async deletePost(siteId: string, id: string) {
    const item = await this.getPost(siteId, id);
    await prisma.post.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.triggerRevalidation(siteId, ['posts', `post:${item.slug}`]);
    return { success: true };
  }

  // =========================================================================
  // 5. TAXONOMY: CATEGORIES & TAGS
  // =========================================================================
  async listCategories(siteId: string) {
    return prisma.category.findMany({ where: { siteId }, orderBy: { name: 'asc' } });
  }

  async createCategory(siteId: string, data: { name: string; slug: string; description?: string }) {
    return prisma.category.create({
      data: { ...data, siteId },
    });
  }

  async deleteCategory(siteId: string, id: string) {
    return prisma.category.delete({ where: { id } });
  }

  async listTags(siteId: string) {
    return prisma.tag.findMany({ where: { siteId }, orderBy: { name: 'asc' } });
  }

  async createTag(siteId: string, data: { name: string; slug: string }) {
    return prisma.tag.create({
      data: { ...data, siteId },
    });
  }

  async deleteTag(siteId: string, id: string) {
    return prisma.tag.delete({ where: { id } });
  }

  // =========================================================================
  // 6. TEAM, TESTIMONIALS, CLIENTS, FAQS, PRICING, TECH, LOCATIONS, JOBS
  // =========================================================================
  async listTeam(siteId: string) {
    return prisma.teamMember.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createTeamMember(siteId: string, data: Prisma.TeamMemberCreateInput) {
    return prisma.teamMember.create({
      data: { ...data, site: { connect: { id: siteId } } },
    });
  }

  async listTestimonials(siteId: string) {
    return prisma.testimonial.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createTestimonial(siteId: string, data: Prisma.TestimonialCreateInput) {
    return prisma.testimonial.create({
      data: { ...data, site: { connect: { id: siteId } } },
    });
  }

  async updateTestimonial(siteId: string, id: string, data: Prisma.TestimonialUpdateInput) {
    const existing = await prisma.testimonial.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Testimonial ${id} not found`);
    return prisma.testimonial.update({
      where: { id },
      data,
    });
  }

  async deleteTestimonial(siteId: string, id: string) {
    const existing = await prisma.testimonial.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Testimonial ${id} not found`);
    return prisma.testimonial.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async listClients(siteId: string) {
    return prisma.client.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createClient(siteId: string, data: Prisma.ClientCreateInput) {
    return prisma.client.create({
      data: { ...data, site: { connect: { id: siteId } } },
    });
  }

  async listFaqs(siteId: string) {
    return prisma.faq.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createFaq(siteId: string, data: Prisma.FaqCreateInput) {
    return prisma.faq.create({
      data: { ...data, site: { connect: { id: siteId } } },
    });
  }

  async updateFaq(siteId: string, id: string, data: Prisma.FaqUpdateInput) {
    const existing = await prisma.faq.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Faq ${id} not found`);
    return prisma.faq.update({
      where: { id },
      data,
    });
  }

  async deleteFaq(siteId: string, id: string) {
    const existing = await prisma.faq.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Faq ${id} not found`);
    return prisma.faq.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async listTechnologies(siteId: string) {
    return prisma.technology.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createTechnology(siteId: string, data: Prisma.TechnologyCreateInput) {
    return prisma.technology.create({
      data: { ...data, site: { connect: { id: siteId } } },
    });
  }

  async listPricing(siteId: string) {
    return prisma.pricingPlan.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createPricing(siteId: string, data: Prisma.PricingPlanCreateInput) {
    return prisma.pricingPlan.create({
      data: { ...data, site: { connect: { id: siteId } } },
    });
  }

  async listLocations(siteId: string) {
    return prisma.location.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createLocation(siteId: string, data: Prisma.LocationCreateInput) {
    return prisma.location.create({
      data: { ...data, site: { connect: { id: siteId } } },
    });
  }

  async listJobs(siteId: string, query: { status?: string }) {
    const where: Prisma.JobWhereInput = { siteId, deletedAt: null };
    if (query.status) where.status = query.status as Prisma.EnumContentStatusFilter;
    return prisma.job.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
    });
  }

  async getJob(siteId: string, id: string) {
    const job = await prisma.job.findFirst({
      where: { id, siteId, deletedAt: null },
    });
    if (!job) throw new NotFoundException(`Job ${id} not found`);
    return job;
  }

  async createJob(siteId: string, userId: string, data: Prisma.JobCreateInput) {
    const raw = data as Record<string, unknown>;
    const body = (raw.body ?? raw.description ?? { type: 'doc', content: [] }) as Prisma.InputJsonValue;
    const cleanData: Record<string, unknown> = { ...raw, body };
    delete cleanData.description;

    const created = await prisma.job.create({
      data: {
        ...cleanData,
        site: { connect: { id: siteId } },
        createdById: userId,
        updatedById: userId,
      } as Prisma.JobCreateInput,
    });
    await this.triggerRevalidation(siteId, ['jobs', `job:${created.slug}`]);
    return created;
  }

  async updateJob(siteId: string, id: string, userId: string, data: Prisma.JobUpdateInput) {
    await this.getJob(siteId, id);
    const raw = data as Record<string, unknown>;
    const cleanData: Record<string, unknown> = { ...raw };
    if (raw.description !== undefined && raw.body === undefined) {
      cleanData.body = raw.description as Prisma.InputJsonValue;
    }
    delete cleanData.description;

    const updated = await prisma.job.update({
      where: { id },
      data: { ...cleanData, updatedById: userId } as Prisma.JobUpdateInput,
    });
    await this.triggerRevalidation(siteId, ['jobs', `job:${updated.slug}`]);
    return updated;
  }

  async deleteJob(siteId: string, id: string) {
    await this.getJob(siteId, id);
    await prisma.job.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { success: true };
  }

  // =========================================================================
  // 7. PUBLIC RESOLVERS BY HOST
  // =========================================================================
  private async resolveSiteId(host: string): Promise<string> {
    const normalizedHost = host.toLowerCase().split(':')[0]?.trim() || 'localhost';

    const domain = await prisma.domain.findUnique({
      where: { host: normalizedHost },
    });
    let siteId: string | undefined = domain?.siteId;

    if (!siteId) {
      if (normalizedHost.includes('site2')) {
        const demo2 = await prisma.site.findUnique({ where: { key: 'citc-demo2' } });
        if (demo2) siteId = demo2.id;
      } else {
        const main = await prisma.site.findFirst({ where: { key: 'citc-main' } });
        if (main) siteId = main.id;
      }
    }

    if (!siteId) throw new NotFoundException('Site not found for host');
    return siteId;
  }

  async getPublicServices(host: string) {
    const siteId = await this.resolveSiteId(host);
    return prisma.service.findMany({
      where: { siteId, status: 'PUBLISHED', deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getPublicServiceBySlug(host: string, slug: string) {
    const siteId = await this.resolveSiteId(host);
    const service = await prisma.service.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null },
    });
    if (!service) throw new NotFoundException(`Service /${slug} not found`);

    // Fetch related FAQs if any
    let faqs: Array<{ id: string; question: string; answer: unknown }> = [];
    if (service.faqIds && service.faqIds.length > 0) {
      faqs = await prisma.faq.findMany({
        where: { id: { in: service.faqIds }, siteId, deletedAt: null },
        select: { id: true, question: true, answer: true },
      });
    }

    return { service, faqs };
  }

  async getPublicIndustries(host: string) {
    const siteId = await this.resolveSiteId(host);
    return prisma.industry.findMany({
      where: { siteId, status: 'PUBLISHED', deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getPublicIndustryBySlug(host: string, slug: string) {
    const siteId = await this.resolveSiteId(host);
    const industry = await prisma.industry.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null },
    });
    if (!industry) throw new NotFoundException(`Industry /${slug} not found`);
    return industry;
  }

  async getPublicProjects(host: string) {
    const siteId = await this.resolveSiteId(host);
    return prisma.project.findMany({
      where: { siteId, status: 'PUBLISHED', deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getPublicProjectBySlug(host: string, slug: string) {
    const siteId = await this.resolveSiteId(host);
    const project = await prisma.project.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null },
    });
    if (!project) throw new NotFoundException(`Project /${slug} not found`);
    return project;
  }

  async getPublicPosts(host: string, query?: { category?: string; tag?: string; search?: string }) {
    const siteId = await this.resolveSiteId(host);
    const where: Prisma.PostWhereInput = {
      siteId,
      status: 'PUBLISHED',
      deletedAt: null,
    };

    if (query?.category) {
      const cat = await prisma.category.findFirst({
        where: { siteId, slug: query.category },
      });
      if (cat) where.categoryIds = { has: cat.id };
    }

    if (query?.tag) {
      const t = await prisma.tag.findFirst({
        where: { siteId, slug: query.tag },
      });
      if (t) where.tagIds = { has: t.id };
    }

    if (query?.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { excerpt: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    return prisma.post.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
    });
  }

  async getPublicPostBySlug(host: string, slug: string) {
    const siteId = await this.resolveSiteId(host);
    const post = await prisma.post.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null },
    });
    if (!post) throw new NotFoundException(`Post /${slug} not found`);

    // Fetch author if present
    let author = null;
    if (post.authorId) {
      author = await prisma.user.findUnique({
        where: { id: post.authorId },
        select: { id: true, name: true, authorProfile: true },
      });
    }

    // Fetch related posts (latest 3 excluding this post)
    const relatedPosts = await prisma.post.findMany({
      where: {
        siteId,
        status: 'PUBLISHED',
        deletedAt: null,
        id: { not: post.id },
      },
      take: 3,
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        publishedAt: true,
        readingTime: true,
      },
    });

    return { post, author, relatedPosts };
  }

  async getPublicCareers(host: string) {
    const siteId = await this.resolveSiteId(host);
    return prisma.job.findMany({
      where: { siteId, status: 'PUBLISHED', deletedAt: null },
      orderBy: { publishedAt: 'desc' },
    });
  }

  async getPublicJobBySlug(host: string, slug: string) {
    const siteId = await this.resolveSiteId(host);
    const job = await prisma.job.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null },
    });
    if (!job) throw new NotFoundException(`Job /${slug} not found`);
    return job;
  }

  async publicSearch(host: string, query: string) {
    if (!query || query.trim().length < 2) return { results: [] };
    const siteId = await this.resolveSiteId(host);
    const q = query.trim();

    const [services, projects, posts] = await Promise.all([
      prisma.service.findMany({
        where: {
          siteId,
          status: 'PUBLISHED',
          deletedAt: null,
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { excerpt: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, title: true, slug: true, excerpt: true },
      }),
      prisma.project.findMany({
        where: {
          siteId,
          status: 'PUBLISHED',
          deletedAt: null,
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { excerpt: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, title: true, slug: true, excerpt: true },
      }),
      prisma.post.findMany({
        where: {
          siteId,
          status: 'PUBLISHED',
          deletedAt: null,
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { excerpt: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, title: true, slug: true, excerpt: true },
      }),
    ]);

    const results = [
      ...services.map((s) => ({ ...s, type: 'Service', url: `/services/${s.slug}` })),
      ...projects.map((p) => ({ ...p, type: 'Case Study', url: `/portfolio/${p.slug}` })),
      ...posts.map((post) => ({ ...post, type: 'Blog Post', url: `/blog/${post.slug}` })),
    ];

    return { results };
  }
}
