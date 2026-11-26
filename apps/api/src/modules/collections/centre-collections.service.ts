// apps/api/src/modules/collections/centre-collections.service.ts
import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { prisma, Prisma, ContentStatus, BatchStatus, EventType, ReviewSource, LeadStatus, TeamKind } from '@citc/db';
import { loadConfig } from '@citc/config';
import { RevalidateService } from '../revalidate/revalidate.service.js';
import { CentreContextService } from '../settings/centre-context.service.js';

@Injectable()
export class CentreCollectionsService {
  private readonly logger = new Logger(CentreCollectionsService.name);
  private readonly showSample: boolean;

  constructor(
    private readonly revalidateService: RevalidateService,
    private readonly centreContextService: CentreContextService,
  ) {
    this.showSample = loadConfig().SHOW_SAMPLE_CONTENT;
  }

  private async getDefaultSiteId(): Promise<string> {
    const site =
      (await prisma.site.findFirst({ where: { key: 'main' }, select: { id: true } })) ||
      (await prisma.site.findFirst({ select: { id: true } }));
    if (!site) throw new NotFoundException('Site not found');
    return site.id;
  }

  private async triggerRevalidation(siteId: string, tags: string[], invalidateCentre = false) {
    if (invalidateCentre) {
      await this.centreContextService.invalidate(siteId);
    }
    try {
      await this.revalidateService.revalidateTags([`site:${siteId}`, ...tags]);
    } catch (err: unknown) {
      this.logger.warn(`Revalidation failed: ${String(err)}`);
    }
  }

  // =========================================================================
  // SUBJECTS
  // =========================================================================
  async listSubjects(siteId: string) {
    return prisma.subject.findMany({
      where: { siteId, deletedAt: null },
      include: { _count: { select: { courses: { where: { deletedAt: null } } } } },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
  }

  async createSubject(siteId: string, data: Record<string, unknown>) {
    const title = String(data.title || data.name || '');
    const created = await prisma.subject.create({
      data: {
        siteId,
        title,
        slug: String(data.slug || ''),
        description: data.description !== undefined ? (data.description as Prisma.InputJsonValue) : undefined,
        icon: data.icon ? String(data.icon) : undefined,
        imageId: data.imageId || data.coverId ? String(data.imageId || data.coverId) : undefined,
        color: data.color ? String(data.color) : undefined,
        sortOrder: Number(data.sortOrder ?? 0),
        status: (data.status as ContentStatus) || 'PUBLISHED',
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['subjects', 'courses']);
    return created;
  }

  async updateSubject(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.subject.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Subject ${id} not found`);
    const titleVal = data.title !== undefined ? String(data.title) : data.name !== undefined ? String(data.name) : undefined;
    const updated = await prisma.subject.update({
      where: { id },
      data: {
        title: titleVal,
        slug: data.slug !== undefined ? String(data.slug) : undefined,
        description: data.description !== undefined ? ((data.description ?? Prisma.JsonNull) as Prisma.InputJsonValue) : undefined,
        icon: data.icon !== undefined ? (data.icon ? String(data.icon) : null) : undefined,
        imageId: data.imageId !== undefined || data.coverId !== undefined ? (data.imageId || data.coverId ? String(data.imageId || data.coverId) : null) : undefined,
        color: data.color !== undefined ? (data.color ? String(data.color) : null) : undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        status: data.status as ContentStatus | undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['subjects', 'courses']);
    return updated;
  }

  async deleteSubject(siteId: string, id: string) {
    const existing = await prisma.subject.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Subject ${id} not found`);
    await prisma.subject.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['subjects', 'courses']);
    return { success: true };
  }

  // =========================================================================
  // COURSES
  // =========================================================================
  async listCourses(siteId: string, query?: { subjectId?: string; status?: string }) {
    const where: Prisma.CourseWhereInput = { siteId, deletedAt: null };
    if (query?.subjectId) where.subjectId = query.subjectId;
    if (query?.status) where.status = query.status as ContentStatus;
    return prisma.course.findMany({
      where,
      include: { subject: { select: { id: true, title: true, slug: true } } },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
  }

  async getCourse(siteId: string, id: string) {
    const course = await prisma.course.findFirst({
      where: { id, siteId, deletedAt: null },
      include: { subject: true, batches: { where: { deletedAt: null }, orderBy: { startDate: 'asc' } } },
    });
    if (!course) throw new NotFoundException(`Course ${id} not found`);
    return course;
  }

  async createCourse(siteId: string, data: Record<string, unknown>) {
    const created = await prisma.course.create({
      data: {
        siteId,
        subjectId: data.subjectId ? String(data.subjectId) : null,
        title: String(data.title || ''),
        slug: String(data.slug || ''),
        shortAnswer: String(data.shortAnswer || data.shortSummary || ''),
        body: (data.body as Prisma.InputJsonValue) ?? undefined,
        duration: String(data.duration || ''),
        durationHours: data.durationHours !== undefined && data.durationHours !== null ? Number(data.durationHours) : null,
        mode: String(data.mode || 'classroom'),
        feeFrom: Number(data.feeFrom ?? 0),
        feeNote: data.feeNote ? String(data.feeNote) : undefined,
        level: data.level ? String(data.level) : undefined,
        outcomes: (data.outcomes as Prisma.InputJsonValue) ?? [],
        tools: (data.tools as Prisma.InputJsonValue) ?? undefined,
        syllabus: (data.syllabus as Prisma.InputJsonValue) ?? [],
        aiIncluded: data.aiIncluded !== undefined ? Boolean(data.aiIncluded) : true,
        certificate: data.certificate ? String(data.certificate) : undefined,
        coverId: data.coverId ? String(data.coverId) : undefined,
        isPopular: Boolean(data.isPopular ?? false),
        trainerIds: Array.isArray(data.trainerIds) ? data.trainerIds.map(String) : [],
        faqIds: Array.isArray(data.faqIds) ? data.faqIds.map(String) : [],
        seo: (data.seo as Prisma.InputJsonValue) ?? undefined,
        status: (data.status as ContentStatus) || 'PUBLISHED',
        sortOrder: Number(data.sortOrder ?? 0),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['courses', `course:${created.slug}`], true);
    return created;
  }

  async updateCourse(siteId: string, id: string, data: Record<string, unknown>) {
    await this.getCourse(siteId, id);
    const updated = await prisma.course.update({
      where: { id },
      data: {
        subjectId: data.subjectId !== undefined ? (data.subjectId ? String(data.subjectId) : null) : undefined,
        title: data.title !== undefined ? String(data.title) : undefined,
        slug: data.slug !== undefined ? String(data.slug) : undefined,
        shortAnswer: data.shortAnswer !== undefined ? String(data.shortAnswer) : data.shortSummary !== undefined ? String(data.shortSummary) : undefined,
        body: data.body !== undefined ? ((data.body ?? Prisma.JsonNull) as Prisma.InputJsonValue) : undefined,
        duration: data.duration !== undefined ? String(data.duration) : undefined,
        durationHours: data.durationHours !== undefined ? (data.durationHours !== null ? Number(data.durationHours) : null) : undefined,
        mode: data.mode !== undefined ? String(data.mode) : undefined,
        feeFrom: data.feeFrom !== undefined && data.feeFrom !== null && data.feeFrom !== '' ? Number(data.feeFrom) : undefined,
        feeNote: data.feeNote !== undefined ? (data.feeNote ? String(data.feeNote) : null) : undefined,
        level: data.level !== undefined ? (data.level ? String(data.level) : null) : undefined,
        outcomes: data.outcomes !== undefined ? (data.outcomes as Prisma.InputJsonValue) : undefined,
        tools: data.tools !== undefined ? ((data.tools ?? Prisma.JsonNull) as Prisma.InputJsonValue) : undefined,
        syllabus: data.syllabus !== undefined ? (data.syllabus as Prisma.InputJsonValue) : undefined,
        aiIncluded: data.aiIncluded !== undefined ? Boolean(data.aiIncluded) : undefined,
        certificate: data.certificate !== undefined ? (data.certificate ? String(data.certificate) : null) : undefined,
        coverId: data.coverId !== undefined ? (data.coverId ? String(data.coverId) : null) : undefined,
        isPopular: data.isPopular !== undefined ? Boolean(data.isPopular) : undefined,
        trainerIds: Array.isArray(data.trainerIds) ? data.trainerIds.map(String) : undefined,
        faqIds: Array.isArray(data.faqIds) ? data.faqIds.map(String) : undefined,
        seo: data.seo !== undefined ? ((data.seo ?? Prisma.JsonNull) as Prisma.InputJsonValue) : undefined,
        status: data.status as ContentStatus | undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['courses', `course:${updated.slug}`], true);
    return updated;
  }

  async deleteCourse(siteId: string, id: string) {
    const existing = await this.getCourse(siteId, id);
    await prisma.course.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['courses', `course:${existing.slug}`], true);
    return { success: true };
  }

  // =========================================================================
  // BATCHES
  // =========================================================================
  async listBatches(siteId: string) {
    return prisma.batch.findMany({
      where: { siteId, deletedAt: null },
      include: { course: { select: { id: true, title: true, slug: true } } },
      orderBy: { startDate: 'asc' },
    });
  }

  async createBatch(siteId: string, data: Record<string, unknown>) {
    if (!data.courseId) throw new BadRequestException('courseId is required');
    const created = await prisma.batch.create({
      data: {
        siteId,
        courseId: String(data.courseId),
        startDate: new Date(String(data.startDate)),
        endDate: data.endDate ? new Date(String(data.endDate)) : null,
        timing: String(data.timing || ''),
        mode: String(data.mode || 'classroom'),
        seatsTotal: Number(data.seatsTotal ?? 20),
        seatsLeft: Number(data.seatsLeft ?? 10),
        status: (data.status as BatchStatus) || 'OPEN',
        isWeekend: Boolean(data.isWeekend ?? false),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['batches', 'courses'], true);
    return created;
  }

  async updateBatch(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.batch.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Batch ${id} not found`);
    const updated = await prisma.batch.update({
      where: { id },
      data: {
        courseId: data.courseId !== undefined ? String(data.courseId) : undefined,
        startDate: data.startDate !== undefined ? new Date(String(data.startDate)) : undefined,
        endDate: data.endDate !== undefined ? (data.endDate ? new Date(String(data.endDate)) : null) : undefined,
        timing: data.timing !== undefined ? String(data.timing) : undefined,
        mode: data.mode !== undefined ? String(data.mode) : undefined,
        seatsTotal: data.seatsTotal !== undefined ? Number(data.seatsTotal) : undefined,
        seatsLeft: data.seatsLeft !== undefined ? Number(data.seatsLeft) : undefined,
        status: data.status as BatchStatus | undefined,
        isWeekend: data.isWeekend !== undefined ? Boolean(data.isWeekend) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['batches', 'courses'], true);
    return updated;
  }

  async deleteBatch(siteId: string, id: string) {
    const existing = await prisma.batch.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Batch ${id} not found`);
    await prisma.batch.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['batches', 'courses'], true);
    return { success: true };
  }

  // =========================================================================
  // EVENTS & WORKSHOPS
  // =========================================================================
  async listEvents(siteId: string) {
    return prisma.centreEvent.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { startAt: 'asc' },
    });
  }

  async createEvent(siteId: string, data: Record<string, unknown>) {
    const created = await prisma.centreEvent.create({
      data: {
        siteId,
        title: String(data.title || ''),
        slug: String(data.slug || ''),
        type: (data.type as EventType) || 'WORKSHOP',
        isFree: data.isFree !== undefined ? Boolean(data.isFree) : true,
        startAt: new Date(String(data.startAt)),
        endAt: data.endAt ? new Date(String(data.endAt)) : null,
        venue: data.venue ? String(data.venue) : undefined,
        mode: String(data.mode || 'in-person'),
        body: (data.body as Prisma.InputJsonValue) ?? undefined,
        coverId: data.coverId ? String(data.coverId) : undefined,
        courseId: data.courseId ? String(data.courseId) : undefined,
        seatsTotal: data.seatsTotal !== undefined && data.seatsTotal !== null ? Number(data.seatsTotal) : null,
        seatsLeft: data.seatsLeft !== undefined && data.seatsLeft !== null ? Number(data.seatsLeft) : null,
        status: (data.status as ContentStatus) || 'PUBLISHED',
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['events']);
    return created;
  }

  async updateEvent(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.centreEvent.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Event ${id} not found`);
    const updated = await prisma.centreEvent.update({
      where: { id },
      data: {
        title: data.title !== undefined ? String(data.title) : undefined,
        slug: data.slug !== undefined ? String(data.slug) : undefined,
        type: data.type as EventType | undefined,
        isFree: data.isFree !== undefined ? Boolean(data.isFree) : undefined,
        startAt: data.startAt !== undefined ? new Date(String(data.startAt)) : undefined,
        endAt: data.endAt !== undefined ? (data.endAt ? new Date(String(data.endAt)) : null) : undefined,
        venue: data.venue !== undefined ? (data.venue ? String(data.venue) : null) : undefined,
        mode: data.mode !== undefined ? String(data.mode) : undefined,
        body: data.body !== undefined ? ((data.body ?? Prisma.JsonNull) as Prisma.InputJsonValue) : undefined,
        coverId: data.coverId !== undefined ? (data.coverId ? String(data.coverId) : null) : undefined,
        courseId: data.courseId !== undefined ? (data.courseId ? String(data.courseId) : null) : undefined,
        seatsTotal: data.seatsTotal !== undefined ? (data.seatsTotal !== null ? Number(data.seatsTotal) : null) : undefined,
        seatsLeft: data.seatsLeft !== undefined ? (data.seatsLeft !== null ? Number(data.seatsLeft) : null) : undefined,
        status: data.status as ContentStatus | undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['events']);
    return updated;
  }

  async deleteEvent(siteId: string, id: string) {
    const existing = await prisma.centreEvent.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Event ${id} not found`);
    await prisma.centreEvent.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['events']);
    return { success: true };
  }

  // =========================================================================
  // PLACEMENT STATS
  // =========================================================================
  async listPlacementStats(siteId: string) {
    return prisma.placementStat.findMany({
      where: { siteId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createPlacementStat(siteId: string, data: Record<string, unknown>) {
    if (!data.asOfDate) throw new BadRequestException('asOfDate is required for placement stats');
    const created = await prisma.placementStat.create({
      data: {
        siteId,
        label: String(data.label || ''),
        value: String(data.value || ''),
        suffix: data.suffix ? String(data.suffix) : undefined,
        asOfDate: new Date(String(data.asOfDate)),
        note: data.note ? String(data.note) : undefined,
        sourceNote: data.sourceNote ? String(data.sourceNote) : undefined,
        sortOrder: Number(data.sortOrder ?? 0),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['placements'], true);
    return created;
  }

  async updatePlacementStat(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.placementStat.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`PlacementStat ${id} not found`);
    const updated = await prisma.placementStat.update({
      where: { id },
      data: {
        label: data.label !== undefined ? String(data.label) : undefined,
        value: data.value !== undefined ? String(data.value) : undefined,
        suffix: data.suffix !== undefined ? (data.suffix ? String(data.suffix) : null) : undefined,
        asOfDate: data.asOfDate !== undefined ? new Date(String(data.asOfDate)) : undefined,
        note: data.note !== undefined ? (data.note ? String(data.note) : null) : undefined,
        sourceNote: data.sourceNote !== undefined ? (data.sourceNote ? String(data.sourceNote) : null) : undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['placements'], true);
    return updated;
  }

  async deletePlacementStat(siteId: string, id: string) {
    const existing = await prisma.placementStat.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`PlacementStat ${id} not found`);
    await prisma.placementStat.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['placements'], true);
    return { success: true };
  }

  // =========================================================================
  // STUDENT STORIES
  // =========================================================================
  async listStudentStories(siteId: string) {
    return prisma.studentStory.findMany({
      where: { siteId, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createStudentStory(siteId: string, data: Record<string, unknown>) {
    const status = (data.status as ContentStatus) || 'DRAFT';
    const consentGiven = Boolean(data.consentGiven ?? false);
    if (status === 'PUBLISHED' && !consentGiven) {
      throw new BadRequestException('Student consent (consentGiven) is required to publish a story');
    }
    const created = await prisma.studentStory.create({
      data: {
        siteId,
        name: String(data.name || data.studentName || ''),
        slug: String(data.slug || ''),
        photoId: data.photoId ? String(data.photoId) : undefined,
        courseId: data.courseId ? String(data.courseId) : undefined,
        batchLabel: data.batchLabel ? String(data.batchLabel) : undefined,
        companyName: data.companyName || data.company ? String(data.companyName || data.company) : undefined,
        companyLogoId: data.companyLogoId ? String(data.companyLogoId) : undefined,
        role: data.role ? String(data.role) : undefined,
        packageText: data.packageText ? String(data.packageText) : undefined,
        quote: String(data.quote || ''),
        story: (data.story || data.body) ? ((data.story || data.body) as Prisma.InputJsonValue) : undefined,
        videoUrl: data.videoUrl ? String(data.videoUrl) : undefined,
        placedOn: data.placedOn ? new Date(String(data.placedOn)) : undefined,
        consentGiven,
        status,
        sortOrder: Number(data.sortOrder ?? 0),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['placements', 'student-stories']);
    return created;
  }

  async updateStudentStory(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.studentStory.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`StudentStory ${id} not found`);
    const nextStatus = (data.status as ContentStatus | undefined) ?? existing.status;
    const nextConsent = data.consentGiven !== undefined ? Boolean(data.consentGiven) : existing.consentGiven;
    if (nextStatus === 'PUBLISHED' && !nextConsent) {
      throw new BadRequestException('Student consent (consentGiven) is required to publish a story');
    }
    const updated = await prisma.studentStory.update({
      where: { id },
      data: {
        name: data.name !== undefined ? String(data.name) : data.studentName !== undefined ? String(data.studentName) : undefined,
        slug: data.slug !== undefined ? String(data.slug) : undefined,
        photoId: data.photoId !== undefined ? (data.photoId ? String(data.photoId) : null) : undefined,
        courseId: data.courseId !== undefined ? (data.courseId ? String(data.courseId) : null) : undefined,
        batchLabel: data.batchLabel !== undefined ? (data.batchLabel ? String(data.batchLabel) : null) : undefined,
        companyName: data.companyName !== undefined || data.company !== undefined ? (data.companyName || data.company ? String(data.companyName || data.company) : null) : undefined,
        companyLogoId: data.companyLogoId !== undefined ? (data.companyLogoId ? String(data.companyLogoId) : null) : undefined,
        role: data.role !== undefined ? (data.role ? String(data.role) : null) : undefined,
        packageText: data.packageText !== undefined ? (data.packageText ? String(data.packageText) : null) : undefined,
        quote: data.quote !== undefined ? String(data.quote) : undefined,
        story: data.story !== undefined || data.body !== undefined ? (((data.story ?? data.body) ?? Prisma.JsonNull) as Prisma.InputJsonValue) : undefined,
        videoUrl: data.videoUrl !== undefined ? (data.videoUrl ? String(data.videoUrl) : null) : undefined,
        placedOn: data.placedOn !== undefined ? (data.placedOn ? new Date(String(data.placedOn)) : null) : undefined,
        consentGiven: data.consentGiven !== undefined ? Boolean(data.consentGiven) : undefined,
        status: data.status as ContentStatus | undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['placements', 'student-stories']);
    return updated;
  }

  async deleteStudentStory(siteId: string, id: string) {
    const existing = await prisma.studentStory.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`StudentStory ${id} not found`);
    await prisma.studentStory.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['placements', 'student-stories']);
    return { success: true };
  }

  // =========================================================================
  // HIRING PARTNERS
  // =========================================================================
  async listHiringPartners(siteId: string) {
    return prisma.hiringPartner.findMany({
      where: { siteId, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async createHiringPartner(siteId: string, data: Record<string, unknown>) {
    const created = await prisma.hiringPartner.create({
      data: {
        siteId,
        name: String(data.name || ''),
        logoId: data.logoId ? String(data.logoId) : undefined,
        url: data.url || data.website ? String(data.url || data.website) : undefined,
        sortOrder: Number(data.sortOrder ?? 0),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['placements', 'hiring-partners']);
    return created;
  }

  async updateHiringPartner(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.hiringPartner.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`HiringPartner ${id} not found`);
    const updated = await prisma.hiringPartner.update({
      where: { id },
      data: {
        name: data.name !== undefined ? String(data.name) : undefined,
        logoId: data.logoId !== undefined ? (data.logoId ? String(data.logoId) : null) : undefined,
        url: data.url !== undefined || data.website !== undefined ? (data.url || data.website ? String(data.url || data.website) : null) : undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['placements', 'hiring-partners']);
    return updated;
  }

  async deleteHiringPartner(siteId: string, id: string) {
    const existing = await prisma.hiringPartner.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`HiringPartner ${id} not found`);
    await prisma.hiringPartner.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['placements', 'hiring-partners']);
    return { success: true };
  }

  // =========================================================================
  // REVIEWS
  // =========================================================================
  async listReviews(siteId: string) {
    return prisma.review.findMany({
      where: { siteId, deletedAt: null },
      orderBy: [{ featured: 'desc' }, { reviewDate: 'desc' }],
    });
  }

  async createReview(siteId: string, data: Record<string, unknown>) {
    const created = await prisma.review.create({
      data: {
        siteId,
        authorName: String(data.authorName || data.reviewerName || ''),
        rating: Number(data.rating ?? 5),
        text: String(data.text || ''),
        source: (data.source as ReviewSource) || 'GOOGLE',
        reviewUrl: data.reviewUrl || data.sourceUrl ? String(data.reviewUrl || data.sourceUrl) : undefined,
        reviewDate: data.reviewDate ? new Date(String(data.reviewDate)) : new Date(),
        authorPhotoId: data.authorPhotoId || data.photoId ? String(data.authorPhotoId || data.photoId) : undefined,
        featured: Boolean(data.featured ?? true),
        sortOrder: Number(data.sortOrder ?? 0),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['reviews']);
    return created;
  }

  async updateReview(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.review.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Review ${id} not found`);
    const updated = await prisma.review.update({
      where: { id },
      data: {
        authorName: data.authorName !== undefined ? String(data.authorName) : data.reviewerName !== undefined ? String(data.reviewerName) : undefined,
        rating: data.rating !== undefined ? Number(data.rating) : undefined,
        text: data.text !== undefined ? String(data.text) : undefined,
        source: data.source as ReviewSource | undefined,
        reviewUrl: data.reviewUrl !== undefined || data.sourceUrl !== undefined ? (data.reviewUrl || data.sourceUrl ? String(data.reviewUrl || data.sourceUrl) : null) : undefined,
        reviewDate: data.reviewDate !== undefined ? new Date(String(data.reviewDate)) : undefined,
        authorPhotoId: data.authorPhotoId !== undefined || data.photoId !== undefined ? (data.authorPhotoId || data.photoId ? String(data.authorPhotoId || data.photoId) : null) : undefined,
        featured: data.featured !== undefined ? Boolean(data.featured) : undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['reviews']);
    return updated;
  }

  async deleteReview(siteId: string, id: string) {
    const existing = await prisma.review.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`Review ${id} not found`);
    await prisma.review.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['reviews']);
    return { success: true };
  }

  // =========================================================================
  // GALLERY ALBUMS
  // =========================================================================
  async listGallery(siteId: string) {
    return prisma.galleryAlbum.findMany({
      where: { siteId, deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createGallery(siteId: string, data: Record<string, unknown>) {
    const created = await prisma.galleryAlbum.create({
      data: {
        siteId,
        title: String(data.title || ''),
        slug: String(data.slug || ''),
        coverId: data.coverId ? String(data.coverId) : undefined,
        items: (data.items as Prisma.InputJsonValue) ?? [],
        takenOn: data.takenOn ? new Date(String(data.takenOn)) : undefined,
        status: (data.status as ContentStatus) || 'PUBLISHED',
        sortOrder: Number(data.sortOrder ?? 0),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['gallery']);
    return created;
  }

  async updateGallery(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.galleryAlbum.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`GalleryAlbum ${id} not found`);
    const updated = await prisma.galleryAlbum.update({
      where: { id },
      data: {
        title: data.title !== undefined ? String(data.title) : undefined,
        slug: data.slug !== undefined ? String(data.slug) : undefined,
        coverId: data.coverId !== undefined ? (data.coverId ? String(data.coverId) : null) : undefined,
        items: data.items !== undefined ? (data.items as Prisma.InputJsonValue) : undefined,
        takenOn: data.takenOn !== undefined ? (data.takenOn ? new Date(String(data.takenOn)) : null) : undefined,
        status: data.status as ContentStatus | undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['gallery']);
    return updated;
  }

  async deleteGallery(siteId: string, id: string) {
    const existing = await prisma.galleryAlbum.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`GalleryAlbum ${id} not found`);
    await prisma.galleryAlbum.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['gallery']);
    return { success: true };
  }

  // =========================================================================
  // COUNSELLING LEADS (with 24h duplicate check + status pipeline)
  // =========================================================================
  async listLeads(
    siteId: string,
    query?: { status?: string; source?: string; courseId?: string; search?: string },
  ) {
    const where: Prisma.CounsellingLeadWhereInput = { siteId };
    if (query?.status) where.status = query.status as LeadStatus;
    if (query?.source) where.source = query.source;
    if (query?.courseId) where.courseInterest = query.courseId;
    if (query?.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { mobile: { contains: query.search, mode: 'insensitive' } },
        { courseInterest: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    return prisma.counsellingLead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateLead(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.counsellingLead.findFirst({ where: { id, siteId } });
    if (!existing) throw new NotFoundException(`CounsellingLead ${id} not found`);
    return prisma.counsellingLead.update({
      where: { id },
      data: {
        status: data.status as LeadStatus | undefined,
        notes: data.notes !== undefined ? ((data.notes ?? Prisma.JsonNull) as Prisma.InputJsonValue) : undefined,
        assignedTo: data.assignedTo !== undefined ? (data.assignedTo ? String(data.assignedTo) : null) : undefined,
        followUpDate: data.followUpDate !== undefined ? (data.followUpDate ? new Date(String(data.followUpDate)) : null) : undefined,
      },
    });
  }

  async submitPublicLead(data: Record<string, unknown>) {
    // Honeypot check
    if (data.website || data._hp) {
      return { ok: true, id: 'ignored' };
    }
    const name = String(data.name || '').trim();
    const rawMobile = String(data.mobile || '').replace(/\D/g, '');
    const mobile = rawMobile.length > 10 ? rawMobile.slice(-10) : rawMobile;
    if (!name || mobile.length !== 10) {
      throw new BadRequestException('Valid name and 10-digit mobile number are required');
    }
    if (!data.consentGiven) {
      throw new BadRequestException('Consent is required');
    }

    const siteId = await this.getDefaultSiteId();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const existing = await prisma.counsellingLead.findFirst({
      where: {
        siteId,
        mobile,
        createdAt: { gte: oneDayAgo },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existing) {
      const currentTouchLog = Array.isArray(existing.touchLog) ? existing.touchLog : [];
      const newTouch = {
        touchedAt: new Date().toISOString(),
        source: String(data.source || 'web'),
        courseInterest: String(data.courseInterest || 'not-sure'),
      };
      const updated = await prisma.counsellingLead.update({
        where: { id: existing.id },
        data: {
          courseInterest: data.courseInterest ? String(data.courseInterest) : existing.courseInterest,
          touchLog: [...currentTouchLog, newTouch] as Prisma.InputJsonValue,
        },
      });
      return { ok: true, duplicate: true, lead: updated };
    }

    const utmPayload =
      data.utmSource || data.utmMedium || data.utmCampaign
        ? ({
            source: data.utmSource ? String(data.utmSource) : undefined,
            medium: data.utmMedium ? String(data.utmMedium) : undefined,
            campaign: data.utmCampaign ? String(data.utmCampaign) : undefined,
          } as Prisma.InputJsonValue)
        : undefined;

    const created = await prisma.counsellingLead.create({
      data: {
        siteId,
        name,
        mobile,
        courseInterest: data.courseInterest ? String(data.courseInterest) : undefined,
        source: String(data.source || 'homepage'),
        pageUrl: data.pageUrl ? String(data.pageUrl) : undefined,
        utm: utmPayload,
        deviceType: data.deviceType ? String(data.deviceType) : undefined,
        consentGiven: true,
        status: 'NEW',
        touchLog: [
          {
            touchedAt: new Date().toISOString(),
            source: String(data.source || 'homepage'),
            courseInterest: String(data.courseInterest || 'not-sure'),
          },
        ] as Prisma.InputJsonValue,
      },
    });
    return { ok: true, duplicate: false, lead: created };
  }

  // =========================================================================
  // PUBLIC QUERIES (respecting SHOW_SAMPLE_CONTENT)
  // =========================================================================
  private sampleWhere() {
    return this.showSample ? {} : { isSample: false };
  }

  async getPublicSubjects() {
    const siteId = await this.getDefaultSiteId();
    return prisma.subject.findMany({
      where: { siteId, status: 'PUBLISHED', deletedAt: null, ...this.sampleWhere() },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
  }

  async getPublicCourses(grouped = false, subjectSlug?: string) {
    const siteId = await this.getDefaultSiteId();
    const sample = this.sampleWhere();
    if (grouped) {
      const subjects = await prisma.subject.findMany({
        where: { siteId, status: 'PUBLISHED', deletedAt: null, ...sample },
        orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
        include: {
          courses: {
            where: { status: 'PUBLISHED', deletedAt: null, ...sample },
            orderBy: [{ isPopular: 'desc' }, { sortOrder: 'asc' }, { title: 'asc' }],
          },
        },
      });
      return subjects.filter((s) => s.courses.length > 0);
    }

    const where: Prisma.CourseWhereInput = {
      siteId,
      status: 'PUBLISHED',
      deletedAt: null,
      ...sample,
    };
    if (subjectSlug) {
      where.subject = { slug: subjectSlug };
    }
    return prisma.course.findMany({
      where,
      include: {
        subject: { select: { id: true, title: true, slug: true } },
        batches: {
          where: { deletedAt: null, status: { in: ['OPEN', 'FILLING_FAST'] }, startDate: { gte: new Date() }, ...sample },
          orderBy: { startDate: 'asc' },
          take: 3,
        },
      },
      orderBy: [{ isPopular: 'desc' }, { sortOrder: 'asc' }, { title: 'asc' }],
    });
  }

  async getPublicCourseBySlug(slug: string) {
    const siteId = await this.getDefaultSiteId();
    const sample = this.sampleWhere();
    const course = await prisma.course.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null, ...sample },
      include: {
        subject: true,
        batches: {
          where: { deletedAt: null, status: { in: ['OPEN', 'FILLING_FAST'] }, startDate: { gte: new Date() }, ...sample },
          orderBy: { startDate: 'asc' },
        },
      },
    });
    if (!course) throw new NotFoundException(`Course /${slug} not found`);
    return course;
  }

  async getPublicBatches() {
    const siteId = await this.getDefaultSiteId();
    return prisma.batch.findMany({
      where: {
        siteId,
        deletedAt: null,
        status: { in: ['OPEN', 'FILLING_FAST'] },
        startDate: { gte: new Date() },
        ...this.sampleWhere(),
      },
      include: { course: { select: { id: true, title: true, slug: true, subject: { select: { slug: true, title: true } } } } },
      orderBy: { startDate: 'asc' },
    });
  }

  async getPublicEvents() {
    const siteId = await this.getDefaultSiteId();
    return prisma.centreEvent.findMany({
      where: {
        siteId,
        status: 'PUBLISHED',
        deletedAt: null,
        startAt: { gte: new Date() },
        ...this.sampleWhere(),
      },
      orderBy: { startAt: 'asc' },
    });
  }

  async getPublicEventBySlug(slug: string) {
    const siteId = await this.getDefaultSiteId();
    const ev = await prisma.centreEvent.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null, ...this.sampleWhere() },
    });
    if (!ev) throw new NotFoundException(`Event /${slug} not found`);
    return ev;
  }

  async getPublicPlacements() {
    const siteId = await this.getDefaultSiteId();
    const sample = this.sampleWhere();
    const [stats, stories, partners] = await Promise.all([
      prisma.placementStat.findMany({
        where: { siteId, deletedAt: null, ...sample },
        orderBy: { sortOrder: 'asc' },
      }),
      prisma.studentStory.findMany({
        where: { siteId, status: 'PUBLISHED', consentGiven: true, deletedAt: null, ...sample },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      prisma.hiringPartner.findMany({
        where: { siteId, deletedAt: null, ...sample },
        orderBy: { sortOrder: 'asc' },
      }),
    ]);
    return { stats, stories, partners };
  }

  async getPublicStudentStoryBySlug(slug: string) {
    const siteId = await this.getDefaultSiteId();
    const story = await prisma.studentStory.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', consentGiven: true, deletedAt: null, ...this.sampleWhere() },
    });
    if (!story) throw new NotFoundException(`Student story /${slug} not found`);
    return story;
  }

  async getPublicReviews() {
    const siteId = await this.getDefaultSiteId();
    return prisma.review.findMany({
      where: { siteId, deletedAt: null, ...this.sampleWhere() },
      orderBy: [{ featured: 'desc' }, { reviewDate: 'desc' }],
    });
  }

  async getPublicGallery() {
    const siteId = await this.getDefaultSiteId();
    return prisma.galleryAlbum.findMany({
      where: { siteId, status: 'PUBLISHED', deletedAt: null, ...this.sampleWhere() },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async getPublicGalleryBySlug(slug: string) {
    const siteId = await this.getDefaultSiteId();
    const album = await prisma.galleryAlbum.findFirst({
      where: { siteId, slug, status: 'PUBLISHED', deletedAt: null, ...this.sampleWhere() },
    });
    if (!album) throw new NotFoundException(`Album /${slug} not found`);
    return album;
  }

  // =========================================================================
  // TEAM / TRAINERS (Doc 16)
  // =========================================================================
  async createTeamMember(siteId: string, data: Record<string, unknown>) {
    const created = await prisma.teamMember.create({
      data: {
        siteId,
        name: String(data.name || ''),
        slug: String(data.slug || ''),
        designation: String(data.designation || ''),
        department: data.department ? String(data.department) : undefined,
        kind: (data.kind as TeamKind) || 'TRAINER',
        photoId: data.photoId ? String(data.photoId) : undefined,
        experienceYears: data.experienceYears !== undefined && data.experienceYears !== null ? Number(data.experienceYears) : undefined,
        specialisations: Array.isArray(data.specialisations) ? data.specialisations.map(String) : [],
        companiesWorkedAt: Array.isArray(data.companiesWorkedAt) ? data.companiesWorkedAt.map(String) : [],
        linkedinUrl: data.linkedinUrl ? String(data.linkedinUrl) : undefined,
        bio: (data.bio as Prisma.InputJsonValue) ?? undefined,
        status: (data.status as ContentStatus) || 'PUBLISHED',
        sortOrder: Number(data.sortOrder ?? 0),
        isSample: Boolean(data.isSample ?? false),
      },
    });
    await this.triggerRevalidation(siteId, ['team'], true);
    return created;
  }

  async updateTeamMember(siteId: string, id: string, data: Record<string, unknown>) {
    const existing = await prisma.teamMember.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`TeamMember ${id} not found`);
    const updated = await prisma.teamMember.update({
      where: { id },
      data: {
        name: data.name !== undefined ? String(data.name) : undefined,
        slug: data.slug !== undefined ? String(data.slug) : undefined,
        designation: data.designation !== undefined ? String(data.designation) : undefined,
        department: data.department !== undefined ? (data.department ? String(data.department) : null) : undefined,
        kind: data.kind as TeamKind | undefined,
        photoId: data.photoId !== undefined ? (data.photoId ? String(data.photoId) : null) : undefined,
        experienceYears: data.experienceYears !== undefined ? (data.experienceYears !== null ? Number(data.experienceYears) : null) : undefined,
        specialisations: Array.isArray(data.specialisations) ? data.specialisations.map(String) : undefined,
        companiesWorkedAt: Array.isArray(data.companiesWorkedAt) ? data.companiesWorkedAt.map(String) : undefined,
        linkedinUrl: data.linkedinUrl !== undefined ? (data.linkedinUrl ? String(data.linkedinUrl) : null) : undefined,
        status: data.status as ContentStatus | undefined,
        sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : undefined,
        isSample: data.isSample !== undefined ? Boolean(data.isSample) : undefined,
      },
    });
    await this.triggerRevalidation(siteId, ['team'], true);
    return updated;
  }

  async deleteTeamMember(siteId: string, id: string) {
    const existing = await prisma.teamMember.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!existing) throw new NotFoundException(`TeamMember ${id} not found`);
    await prisma.teamMember.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.triggerRevalidation(siteId, ['team'], true);
    return { success: true };
  }
}
