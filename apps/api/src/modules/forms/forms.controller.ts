// apps/api/src/modules/forms/forms.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Headers,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  StreamableFile,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync, createReadStream } from 'node:fs';
import { join, extname } from 'node:path';
import type { Request, Response } from 'express';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { SiteScopeGuard } from '../../common/guards/site-scope.guard.js';
import { RbacGuard } from '../../common/guards/rbac.guard.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { CurrentSite, type SiteContext } from '../../common/decorators/current-site.decorator.js';
import { FormsService } from './forms.service.js';
import { loadConfig } from '@citc/config';

// Temporary upload configuration for resumes
const tmpStorage = diskStorage({
  destination: (_req, _file, cb) => {
    const config = loadConfig();
    const dir = join(process.cwd(), config.UPLOAD_DIR, 'tmp');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, `resume-${unique}${extname(file.originalname)}`);
  },
});

@Controller()
export class FormsController {
  constructor(private readonly formsService: FormsService) {}

  // =========================================================================
  // PUBLIC ENDPOINTS
  // =========================================================================

  @Public()
  @Get('public/forms/:key')
  async getPublicForm(
    @Param('key') key: string,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    const siteId = await (this.formsService as any).resolveSiteId(host);
    const form = await this.formsService.getFormByKey(siteId, key);
    return {
      id: form.id,
      name: form.name,
      key: form.key,
      fields: form.fields,
      settings: form.settings,
    };
  }

  @Public()
  @Post('public/forms/:key/submit')
  @HttpCode(HttpStatus.OK)
  async submitPublicForm(
    @Param('key') key: string,
    @Body() body: any,
    @Req() req: Request,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || req.headers.host || 'localhost';
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'unknown';

    return this.formsService.submitPublicForm(host, key, body, ip, userAgent);
  }

  @Public()
  @Post('public/newsletter/subscribe')
  @HttpCode(HttpStatus.OK)
  async subscribeNewsletter(
    @Body() body: { email: string },
    @Req() req: Request,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || req.headers.host || 'localhost';
    if (!body?.email) throw new BadRequestException('email is required');
    return this.formsService.subscribeNewsletter(host, body.email);
  }

  @Public()
  @Post('public/careers/:jobSlug/apply')
  @UseInterceptors(FileInterceptor('resume', { storage: tmpStorage, limits: { fileSize: 5 * 1024 * 1024 } }))
  async applyCareer(
    @Param('jobSlug') jobSlug: string,
    @Body() body: any,
    @UploadedFile() resumeFile: Express.Multer.File,
    @Req() req: Request,
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || req.headers.host || 'localhost';
    return this.formsService.applyJob(host, jobSlug, body, resumeFile);
  }

  @Public()
  @Get('public/lead-popup')
  async getPublicLeadPopup(
    @Query('host') hostQuery?: string,
    @Headers('x-site-host') hostHeader?: string,
  ) {
    const host = hostQuery || hostHeader || 'localhost';
    return this.formsService.getLeadPopupConfig(host);
  }

  // =========================================================================
  // ADMIN FORMS CRUD
  // =========================================================================

  @Get('admin/forms')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('forms.read')
  async listForms(@CurrentSite() site: SiteContext) {
    return this.formsService.listForms(site.id);
  }

  @Get('admin/forms/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('forms.read')
  async getForm(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.formsService.getFormById(site.id, id);
  }

  @Post('admin/forms')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('forms.write')
  async createForm(@CurrentSite() site: SiteContext, @Body() body: any) {
    return this.formsService.createForm(site.id, body);
  }

  @Put('admin/forms/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('forms.write')
  async updateForm(
    @CurrentSite() site: SiteContext,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.formsService.updateForm(site.id, id, body);
  }

  @Delete('admin/forms/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('forms.delete')
  async deleteForm(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.formsService.deleteForm(site.id, id);
  }

  // =========================================================================
  // ADMIN SUBMISSIONS INBOX & CSV EXPORT
  // =========================================================================

  @Get('admin/submissions')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('submissions.read')
  async listSubmissions(
    @CurrentSite() site: SiteContext,
    @Query('formId') formId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.formsService.listSubmissions(site.id, {
      formId,
      status,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get('admin/submissions/export.csv')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('submissions.read')
  async exportSubmissionsCsv(
    @CurrentSite() site: SiteContext,
    @Res() res: Response,
    @Query('formId') formId?: string,
  ) {
    const csvContent = await this.formsService.exportSubmissionsCsv(site.id, formId);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="submissions-${site.id}-${Date.now()}.csv"`);
    res.send(csvContent);
  }

  @Get('admin/submissions/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('submissions.read')
  async getSubmission(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.formsService.getSubmissionById(site.id, id);
  }

  @Patch('admin/submissions/:id/status')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('submissions.write')
  async updateSubmissionStatus(
    @CurrentSite() site: SiteContext,
    @Param('id') id: string,
    @Body() body: { status: string; notes?: any },
  ) {
    return this.formsService.updateSubmissionStatus(site.id, id, body.status, body.notes);
  }

  @Delete('admin/submissions/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('submissions.delete')
  async deleteSubmission(@CurrentSite() site: SiteContext, @Param('id') id: string) {
    return this.formsService.deleteSubmission(site.id, id);
  }

  // =========================================================================
  // ADMIN HR PIPELINE & PRIVATE RESUME DOWNLOAD
  // =========================================================================

  @Get('admin/applications')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('applications.read')
  async listApplications(
    @CurrentSite() site: SiteContext,
    @Query('jobId') jobId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.formsService.listApplications(site.id, { jobId, status, search });
  }

  @Get('admin/applications/:id')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('applications.read')
  async getApplication(
    @CurrentSite() site: SiteContext,
    @Param('id') id: string,
  ) {
    return this.formsService.getApplicationById(site.id, id);
  }

  @Patch('admin/applications/:id/status')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('applications.write')
  async updateApplicationStatus(
    @CurrentSite() site: SiteContext,
    @Param('id') id: string,
    @Body() body: { status: string; notes?: string },
  ) {
    return this.formsService.updateApplicationStatus(site.id, id, body.status, body.notes);
  }

  @Get('admin/applications/:id/resume')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('applications.read')
  async downloadResume(
    @CurrentSite() site: SiteContext,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const file = await this.formsService.getResumeDownload(site.id, id);
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${file.filename}"`,
    });
    const stream = createReadStream(file.filePath);
    return new StreamableFile(stream);
  }

  // =========================================================================
  // ADMIN LEAD POPUP
  // =========================================================================

  @Get('admin/lead-popup')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('settings.write')
  async getLeadPopup(@CurrentSite() site: SiteContext) {
    return this.formsService.getLeadPopupConfig(site.id);
  }

  @Put('admin/lead-popup')
  @UseGuards(AuthGuard, SiteScopeGuard, RbacGuard)
  @Permissions('settings.write')
  async updateLeadPopup(
    @CurrentSite() site: SiteContext,
    @Body() body: any,
  ) {
    return this.formsService.updateLeadPopupConfig(site.id, body);
  }
}

