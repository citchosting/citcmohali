// apps/api/src/modules/collections/centre-collections.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { CentreCollectionsService } from './centre-collections.service.js';

@ApiTags('centre-collections')
@Controller()
export class CentreCollectionsController {
  constructor(private readonly service: CentreCollectionsService) {}

  // =========================================================================
  // PUBLIC ROUTES
  // =========================================================================
  @Public()
  @Get('public/collections/subjects')
  getPublicSubjects() {
    return this.service.getPublicSubjects();
  }

  @Public()
  @Get('public/collections/courses')
  getPublicCourses(@Query('grouped') grouped?: string, @Query('subject') subject?: string) {
    return this.service.getPublicCourses(grouped === 'true', subject);
  }

  @Public()
  @Get('public/collections/courses/:slug')
  getPublicCourseBySlug(@Param('slug') slug: string) {
    return this.service.getPublicCourseBySlug(slug);
  }

  @Public()
  @Get('public/collections/batches')
  getPublicBatches() {
    return this.service.getPublicBatches();
  }

  @Public()
  @Get('public/collections/events')
  getPublicEvents() {
    return this.service.getPublicEvents();
  }

  @Public()
  @Get('public/collections/events/:slug')
  getPublicEventBySlug(@Param('slug') slug: string) {
    return this.service.getPublicEventBySlug(slug);
  }

  @Public()
  @Get('public/collections/placements')
  getPublicPlacements() {
    return this.service.getPublicPlacements();
  }

  @Public()
  @Get('public/collections/student-stories/:slug')
  getPublicStudentStoryBySlug(@Param('slug') slug: string) {
    return this.service.getPublicStudentStoryBySlug(slug);
  }

  @Public()
  @Get('public/collections/reviews')
  getPublicReviews() {
    return this.service.getPublicReviews();
  }

  @Public()
  @Get('public/collections/gallery')
  getPublicGallery() {
    return this.service.getPublicGallery();
  }

  @Public()
  @Get('public/collections/gallery/:slug')
  getPublicGalleryBySlug(@Param('slug') slug: string) {
    return this.service.getPublicGalleryBySlug(slug);
  }

  @Public()
  @Post('public/counselling-leads')
  submitPublicLead(@Body() data: Record<string, unknown>) {
    return this.service.submitPublicLead(data);
  }

  // =========================================================================
  // ADMIN SUBJECTS
  // =========================================================================
  @Get('admin/collections/subjects')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  listSubjects(@CurrentSite() site: SiteContext) {
    return this.service.listSubjects(site.id);
  }

  @Post('admin/collections/subjects')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.create')
  createSubject(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createSubject(site.id, data);
  }

  @Put('admin/collections/subjects/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.update')
  updateSubject(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateSubject(site.id, id, data);
  }

  @Delete('admin/collections/subjects/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  deleteSubject(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteSubject(site.id, id);
  }

  // =========================================================================
  // ADMIN COURSES
  // =========================================================================
  @Get('admin/collections/courses')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  listCourses(@CurrentSite() site: SiteContext, @Query('subjectId') subjectId?: string, @Query('status') status?: string) {
    return this.service.listCourses(site.id, { subjectId, status });
  }

  @Get('admin/collections/courses/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  getCourse(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.getCourse(site.id, id);
  }

  @Post('admin/collections/courses')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.create')
  createCourse(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createCourse(site.id, data);
  }

  @Put('admin/collections/courses/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.update')
  updateCourse(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateCourse(site.id, id, data);
  }

  @Delete('admin/collections/courses/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  deleteCourse(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteCourse(site.id, id);
  }

  // =========================================================================
  // ADMIN BATCHES
  // =========================================================================
  @Get('admin/collections/batches')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  listBatches(@CurrentSite() site: SiteContext) {
    return this.service.listBatches(site.id);
  }

  @Post('admin/collections/batches')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.create')
  createBatch(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createBatch(site.id, data);
  }

  @Put('admin/collections/batches/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.update')
  updateBatch(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateBatch(site.id, id, data);
  }

  @Delete('admin/collections/batches/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  deleteBatch(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteBatch(site.id, id);
  }

  // =========================================================================
  // ADMIN EVENTS
  // =========================================================================
  @Get('admin/collections/events')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  listEvents(@CurrentSite() site: SiteContext) {
    return this.service.listEvents(site.id);
  }

  @Post('admin/collections/events')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.create')
  createEvent(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createEvent(site.id, data);
  }

  @Put('admin/collections/events/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.update')
  updateEvent(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateEvent(site.id, id, data);
  }

  @Delete('admin/collections/events/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  deleteEvent(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteEvent(site.id, id);
  }

  // =========================================================================
  // ADMIN PLACEMENT STATS
  // =========================================================================
  @Get('admin/collections/placement-stats')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  listPlacementStats(@CurrentSite() site: SiteContext) {
    return this.service.listPlacementStats(site.id);
  }

  @Post('admin/collections/placement-stats')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.create')
  createPlacementStat(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createPlacementStat(site.id, data);
  }

  @Put('admin/collections/placement-stats/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.update')
  updatePlacementStat(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updatePlacementStat(site.id, id, data);
  }

  @Delete('admin/collections/placement-stats/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  deletePlacementStat(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deletePlacementStat(site.id, id);
  }

  // =========================================================================
  // ADMIN STUDENT STORIES
  // =========================================================================
  @Get('admin/collections/student-stories')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  listStudentStories(@CurrentSite() site: SiteContext) {
    return this.service.listStudentStories(site.id);
  }

  @Post('admin/collections/student-stories')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.create')
  createStudentStory(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createStudentStory(site.id, data);
  }

  @Put('admin/collections/student-stories/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.update')
  updateStudentStory(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateStudentStory(site.id, id, data);
  }

  @Delete('admin/collections/student-stories/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  deleteStudentStory(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteStudentStory(site.id, id);
  }

  // =========================================================================
  // ADMIN HIRING PARTNERS
  // =========================================================================
  @Get('admin/collections/hiring-partners')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.read')
  listHiringPartners(@CurrentSite() site: SiteContext) {
    return this.service.listHiringPartners(site.id);
  }

  @Post('admin/collections/hiring-partners')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.create')
  createHiringPartner(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createHiringPartner(site.id, data);
  }

  @Put('admin/collections/hiring-partners/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.update')
  updateHiringPartner(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateHiringPartner(site.id, id, data);
  }

  @Delete('admin/collections/hiring-partners/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('services.delete')
  deleteHiringPartner(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteHiringPartner(site.id, id);
  }

  // =========================================================================
  // ADMIN REVIEWS
  // =========================================================================
  @Get('admin/collections/reviews')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.read')
  listReviews(@CurrentSite() site: SiteContext) {
    return this.service.listReviews(site.id);
  }

  @Post('admin/collections/reviews')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.create')
  createReview(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createReview(site.id, data);
  }

  @Put('admin/collections/reviews/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.update')
  updateReview(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateReview(site.id, id, data);
  }

  @Delete('admin/collections/reviews/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('testimonials.delete')
  deleteReview(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteReview(site.id, id);
  }

  // =========================================================================
  // ADMIN GALLERY
  // =========================================================================
  @Get('admin/collections/gallery')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('media.read')
  listGallery(@CurrentSite() site: SiteContext) {
    return this.service.listGallery(site.id);
  }

  @Post('admin/collections/gallery')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('media.upload')
  createGallery(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createGallery(site.id, data);
  }

  @Put('admin/collections/gallery/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('media.upload')
  updateGallery(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateGallery(site.id, id, data);
  }

  @Delete('admin/collections/gallery/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('media.delete')
  deleteGallery(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteGallery(site.id, id);
  }

  // =========================================================================
  // ADMIN COUNSELLING LEADS
  // =========================================================================
  @Get('admin/collections/counselling-leads')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('submissions.read')
  listLeads(
    @CurrentSite() site: SiteContext,
    @Query('status') status?: string,
    @Query('source') source?: string,
    @Query('courseId') courseId?: string,
    @Query('search') search?: string,
  ) {
    return this.service.listLeads(site.id, { status, source, courseId, search });
  }

  @Patch('admin/collections/counselling-leads/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('submissions.update')
  updateLead(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateLead(site.id, id, data);
  }

  // =========================================================================
  // ADMIN TEAM CRUD
  // =========================================================================
  @Post('admin/team')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('team.create')
  createTeamMember(@CurrentSite() site: SiteContext, @Body() data: Record<string, unknown>) {
    return this.service.createTeamMember(site.id, data);
  }

  @Put('admin/team/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('team.update')
  updateTeamMember(@CurrentSite() site: SiteContext, @Param('id') id: string, @Body() data: Record<string, unknown>) {
    return this.service.updateTeamMember(site.id, id, data);
  }

  @Delete('admin/team/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('team.delete')
  deleteTeamMember(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.service.deleteTeamMember(site.id, id);
  }
}
