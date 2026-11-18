// apps/api/src/modules/collections/collections.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  Headers,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CollectionsService } from './collections.service.js';

@ApiTags('collections')
@Controller()
export class CollectionsController {
  constructor(private readonly collectionsService: CollectionsService) {}

  // =========================================================================
  // PUBLIC ROUTES
  // =========================================================================
  @Public()
  @Get('public/collections/services')
  async getPublicServices(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicServices(host);
  }

  @Public()
  @Get('public/collections/services/:slug')
  async getPublicServiceBySlug(
    @Param('slug') slug: string,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicServiceBySlug(host, slug);
  }

  @Public()
  @Get('public/collections/industries')
  async getPublicIndustries(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicIndustries(host);
  }

  @Public()
  @Get('public/collections/industries/:slug')
  async getPublicIndustryBySlug(
    @Param('slug') slug: string,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicIndustryBySlug(host, slug);
  }

  @Public()
  @Get('public/collections/projects')
  async getPublicProjects(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicProjects(host);
  }

  @Public()
  @Get('public/collections/projects/:slug')
  async getPublicProjectBySlug(
    @Param('slug') slug: string,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicProjectBySlug(host, slug);
  }

  @Public()
  @Get('public/collections/posts')
  async getPublicPosts(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
    @Query('category') category?: string,
    @Query('tag') tag?: string,
    @Query('search') search?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicPosts(host, { category, tag, search });
  }

  @Public()
  @Get('public/collections/posts/:slug')
  async getPublicPostBySlug(
    @Param('slug') slug: string,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicPostBySlug(host, slug);
  }

  @Public()
  @Get('public/collections/jobs')
  async getPublicCareers(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicCareers(host);
  }

  @Public()
  @Get('public/collections/jobs/:slug')
  async getPublicJobBySlug(
    @Param('slug') slug: string,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.getPublicJobBySlug(host, slug);
  }

  @Public()
  @Get('public/search')
  async publicSearch(
    @Query('q') query: string,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.collectionsService.publicSearch(host, query || '');
  }

  // =========================================================================
  // ADMIN SERVICES
  // =========================================================================
  @Get('admin/services')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  async listServices(
    @CurrentSite() site: SiteContext,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.collectionsService.listServices(site.id, { status, search });
  }

  @Get('admin/services/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  async getService(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.getService(site.id, id);
  }

  @Post('admin/services')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.write')
  async createService(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    if (!body.title || !body.slug) throw new BadRequestException('title and slug are required');
    return this.collectionsService.createService(site.id, user.id, body);
  }

  @Put('admin/services/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.write')
  async updateService(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    return this.collectionsService.updateService(site.id, id, user.id, body);
  }

  @Delete('admin/services/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  async deleteService(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteService(site.id, id);
  }

  @Post('admin/services/:id/duplicate')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.write')
  async duplicateService(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.collectionsService.duplicateService(site.id, id, user.id);
  }

  // =========================================================================
  // ADMIN INDUSTRIES
  // =========================================================================
  @Get('admin/industries')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('industries.read')
  async listIndustries(@CurrentSite() site: SiteContext, @Query('status') status?: string) {
    return this.collectionsService.listIndustries(site.id, { status });
  }

  @Get('admin/industries/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('industries.read')
  async getIndustry(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.getIndustry(site.id, id);
  }

  @Post('admin/industries')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('industries.write')
  async createIndustry(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    if (!body.title || !body.slug) throw new BadRequestException('title and slug are required');
    return this.collectionsService.createIndustry(site.id, user.id, body);
  }

  @Put('admin/industries/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('industries.write')
  async updateIndustry(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    return this.collectionsService.updateIndustry(site.id, id, user.id, body);
  }

  @Delete('admin/industries/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('industries.delete')
  async deleteIndustry(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteIndustry(site.id, id);
  }

  // =========================================================================
  // ADMIN PROJECTS
  // =========================================================================
  @Get('admin/projects')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('projects.read')
  async listProjects(
    @CurrentSite() site: SiteContext,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.collectionsService.listProjects(site.id, { status, search });
  }

  @Get('admin/projects/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('projects.read')
  async getProject(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.getProject(site.id, id);
  }

  @Post('admin/projects')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('projects.write')
  async createProject(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    if (!body.title || !body.slug) throw new BadRequestException('title and slug are required');
    return this.collectionsService.createProject(site.id, user.id, body);
  }

  @Put('admin/projects/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('projects.write')
  async updateProject(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    return this.collectionsService.updateProject(site.id, id, user.id, body);
  }

  @Delete('admin/projects/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('projects.delete')
  async deleteProject(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteProject(site.id, id);
  }

  // =========================================================================
  // ADMIN POSTS
  // =========================================================================
  @Get('admin/posts')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('posts.read')
  async listPosts(
    @CurrentSite() site: SiteContext,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.collectionsService.listPosts(site.id, { status, search });
  }

  @Get('admin/posts/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('posts.read')
  async getPost(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.getPost(site.id, id);
  }

  @Post('admin/posts')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('posts.write')
  async createPost(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    if (!body.title || !body.slug) throw new BadRequestException('title and slug are required');
    return this.collectionsService.createPost(site.id, user.id, body);
  }

  @Put('admin/posts/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('posts.write')
  async updatePost(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    return this.collectionsService.updatePost(site.id, id, user.id, body);
  }

  @Delete('admin/posts/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('posts.delete')
  async deletePost(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deletePost(site.id, id);
  }

  // =========================================================================
  // ADMIN TAXONOMY: CATEGORIES & TAGS
  // =========================================================================
  @Get('admin/categories')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('categories.read')
  async listCategories(@CurrentSite() site: SiteContext) {
    return this.collectionsService.listCategories(site.id);
  }

  @Post('admin/categories')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('categories.write')
  async createCategory(
    @CurrentSite() site: SiteContext,
    @Body() body: { name: string; slug: string; description?: string },
  ) {
    return this.collectionsService.createCategory(site.id, body);
  }

  @Delete('admin/categories/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('categories.delete')
  async deleteCategory(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteCategory(site.id, id);
  }

  @Get('admin/tags')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('tags.read')
  async listTags(@CurrentSite() site: SiteContext) {
    return this.collectionsService.listTags(site.id);
  }

  @Post('admin/tags')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('tags.write')
  async createTag(
    @CurrentSite() site: SiteContext,
    @Body() body: { name: string; slug: string },
  ) {
    return this.collectionsService.createTag(site.id, body);
  }

  @Delete('admin/tags/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('tags.delete')
  async deleteTag(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteTag(site.id, id);
  }

  // =========================================================================
  // ADMIN JOBS / CAREERS
  // =========================================================================
  @Get('admin/jobs')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('jobs.read')
  async listJobs(@CurrentSite() site: SiteContext, @Query('status') status?: string) {
    return this.collectionsService.listJobs(site.id, { status });
  }

  @Get('admin/jobs/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('jobs.read')
  async getJob(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.getJob(site.id, id);
  }

  @Post('admin/jobs')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('jobs.write')
  async createJob(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    if (!body.title || !body.slug) throw new BadRequestException('title and slug are required');
    return this.collectionsService.createJob(site.id, user.id, body);
  }

  @Put('admin/jobs/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('jobs.write')
  async updateJob(
    @CurrentSite() site: SiteContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    @Body() body: any,
  ) {
    return this.collectionsService.updateJob(site.id, id, user.id, body);
  }

  @Delete('admin/jobs/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('jobs.delete')
  async deleteJob(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteJob(site.id, id);
  }

  // =========================================================================
  // ADMIN TEAM, TESTIMONIALS, FAQS, PRICING
  // =========================================================================
  @Get('admin/team')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('team.read')
  async listTeam(@CurrentSite() site: SiteContext) {
    return this.collectionsService.listTeam(site.id);
  }

  @Get('admin/testimonials')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.read')
  async listTestimonials(@CurrentSite() site: SiteContext) {
    return this.collectionsService.listTestimonials(site.id);
  }

  @Post('admin/testimonials')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.create')
  async createTestimonial(@CurrentSite() site: SiteContext, @Body() data: any) {
    return this.collectionsService.createTestimonial(site.id, data);
  }

  @Put('admin/testimonials/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.update')
  async updateTestimonial(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: any) {
    return this.collectionsService.updateTestimonial(site.id, id, data);
  }

  @Delete('admin/testimonials/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.delete')
  async deleteTestimonial(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteTestimonial(site.id, id);
  }

  @Get('admin/faqs')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('faqs.read')
  async listFaqs(@CurrentSite() site: SiteContext) {
    return this.collectionsService.listFaqs(site.id);
  }

  @Post('admin/faqs')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('faqs.create')
  async createFaq(@CurrentSite() site: SiteContext, @Body() data: any) {
    return this.collectionsService.createFaq(site.id, data);
  }

  @Put('admin/faqs/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('faqs.update')
  async updateFaq(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: any) {
    return this.collectionsService.updateFaq(site.id, id, data);
  }

  @Delete('admin/faqs/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('faqs.delete')
  async deleteFaq(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.collectionsService.deleteFaq(site.id, id);
  }

  @Get('admin/pricing')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('pricing.read')
  async listPricing(@CurrentSite() site: SiteContext) {
    return this.collectionsService.listPricing(site.id);
  }
}

