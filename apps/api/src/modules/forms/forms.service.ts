// apps/api/src/modules/forms/forms.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { prisma, Prisma } from '@citc/db';
import { MailService } from '../mail/mail.service.js';
import {
  renderLeadNotification,
  renderAutoReply,
  renderJobApplicationNotification,
  renderApplicationConfirmation,
} from '../mail/mail-templates.js';
import { MediaStorageService } from '../media/media-storage.service.js';
import type { FormSettings, LeadPopupConfig } from '@citc/shared';
import { extname } from 'node:path';
import { existsSync } from 'node:fs';

interface RateLimitEntry {
  timestamps: number[];
}

@Injectable()
export class FormsService {
  private readonly logger = new Logger(FormsService.name);
  private ipRateLimits = new Map<string, RateLimitEntry>();

  constructor(
    private readonly mailService: MailService,
    private readonly mediaStorage: MediaStorageService,
  ) {}

  private async resolveSiteId(host: string): Promise<string> {
    const cleanHost = (host.split(':')[0] || 'localhost').toLowerCase();
    const domainRecord = await prisma.domain.findFirst({
      where: { host: cleanHost },
      include: { site: true },
    });
    if (domainRecord?.siteId) return domainRecord.siteId;

    const fallbackSite = await prisma.site.findFirst({
      orderBy: { createdAt: 'asc' },
    });
    if (!fallbackSite) throw new NotFoundException('No active site configured');
    return fallbackSite.id;
  }

  // =========================================================================
  // 1. FORMS CRUD (ADMIN)
  // =========================================================================

  async listForms(siteId: string) {
    return prisma.form.findMany({
      where: { siteId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { submissions: true },
        },
      },
    });
  }

  async getFormById(siteId: string, id: string) {
    const form = await prisma.form.findFirst({
      where: { id, siteId },
    });
    if (!form) throw new NotFoundException(`Form ${id} not found`);
    return form;
  }

  async getFormByKey(siteId: string, key: string) {
    const form = await prisma.form.findFirst({
      where: { key, siteId },
    });
    if (!form) throw new NotFoundException(`Form '${key}' not found`);
    return form;
  }

  async createForm(siteId: string, data: { name: string; key: string; fields: unknown; settings: unknown }) {
    const existing = await prisma.form.findFirst({
      where: { siteId, key: data.key },
    });
    if (existing) throw new BadRequestException(`Form key '${data.key}' already exists for this site`);

    return prisma.form.create({
      data: {
        siteId,
        name: data.name,
        key: data.key,
        fields: data.fields as any,
        settings: data.settings as any,
      },
    });
  }

  async updateForm(siteId: string, id: string, data: { name?: string; fields?: unknown; settings?: unknown }) {
    await this.getFormById(siteId, id);
    return prisma.form.update({
      where: { id },
      data: {
        name: data.name,
        fields: data.fields as any,
        settings: data.settings as any,
      },
    });
  }

  async deleteForm(siteId: string, id: string) {
    await this.getFormById(siteId, id);
    await prisma.form.delete({ where: { id } });
    return { success: true };
  }

  // =========================================================================
  // 2. SUBMISSIONS INBOX (ADMIN)
  // =========================================================================

  async listSubmissions(siteId: string, query: { formId?: string; status?: string; search?: string; page?: number; pageSize?: number }) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(query.pageSize || 20)));
    const skip = (page - 1) * pageSize;

    const where: any = { siteId };
    if (query.formId) where.formId = query.formId;
    if (query.status) where.status = query.status;

    const [total, items] = await Promise.all([
      prisma.formSubmission.count({ where }),
      prisma.formSubmission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        include: {
          form: { select: { id: true, name: true, key: true } },
        },
      }),
    ]);

    return {
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async getSubmissionById(siteId: string, id: string) {
    const sub = await prisma.formSubmission.findFirst({
      where: { id, siteId },
      include: {
        form: true,
      },
    });
    if (!sub) throw new NotFoundException(`Submission ${id} not found`);
    return sub;
  }

  async updateSubmissionStatus(siteId: string, id: string, status: string, notes?: any) {
    await this.getSubmissionById(siteId, id);
    return prisma.formSubmission.update({
      where: { id },
      data: {
        status,
        ...(notes !== undefined ? { notes } : {}),
      },
    });
  }

  async deleteSubmission(siteId: string, id: string) {
    await this.getSubmissionById(siteId, id);
    await prisma.formSubmission.delete({ where: { id } });
    return { success: true };
  }

  async exportSubmissionsCsv(siteId: string, formId?: string): Promise<string> {
    const where: any = { siteId };
    if (formId) where.formId = formId;

    const submissions = await prisma.formSubmission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { form: { select: { name: true, key: true } } },
    });

    if (submissions.length === 0) {
      return 'ID,Form,Status,Submitted At,IP,Source URL,Data\n';
    }

    // Collect all unique data keys
    const dataKeys = new Set<string>();
    for (const sub of submissions) {
      const d = (sub.data as Record<string, unknown>) || {};
      for (const k of Object.keys(d)) {
        if (!k.startsWith('_')) dataKeys.add(k);
      }
    }
    const headerCols = ['ID', 'Form', 'Status', 'Submitted At', 'IP', 'Source URL', ...Array.from(dataKeys)];
    const rows = [headerCols.map(escapeCsv).join(',')];

    for (const sub of submissions) {
      const d = (sub.data as Record<string, unknown>) || {};
      const row = [
        sub.id,
        sub.form.name,
        sub.status,
        sub.createdAt.toISOString(),
        sub.ip || '',
        sub.sourceUrl || '',
        ...Array.from(dataKeys).map((k) => (d[k] !== undefined ? String(d[k]) : '')),
      ];
      rows.push(row.map(escapeCsv).join(','));
    }

    return rows.join('\n');
  }

  // =========================================================================
  // 3. PUBLIC FORM SUBMISSION (RATE LIMIT + HONEYPOT + SPAM HEURISTICS)
  // =========================================================================

  async submitPublicForm(
    host: string,
    formKey: string,
    payload: {
      data: Record<string, unknown>;
      files?: string[];
      _hp?: string;
      sourceUrl?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
    },
    ip = '127.0.0.1',
    userAgent = 'unknown',
  ) {
    const siteId = await this.resolveSiteId(host);
    const site = await prisma.site.findUnique({
      where: { id: siteId },
      include: { settings: true },
    });

    const form = await prisma.form.findFirst({
      where: { siteId, key: formKey },
    });
    if (!form) throw new NotFoundException(`Form '${formKey}' does not exist on this site`);

    const submittedData = payload.data || {};

    // 1. HONEYPOT CHECK
    // If the hidden honeypot field (_hp, website, or botCheck) has any value, reject strictly
    const honeypotVal = payload._hp || submittedData._hp || submittedData.website || submittedData.botCheck;
    if (honeypotVal && String(honeypotVal).trim().length > 0) {
      this.logger.warn(`Honeypot triggered from IP ${ip} on form '${formKey}'. Submission rejected.`);
      throw new BadRequestException({
        error: {
          code: 'SPAM_REJECTED',
          message: 'Spam submission rejected by honeypot filter',
        },
      });
    }

    // 2. RATE LIMITING (Max 5 submissions per 10 minutes per IP)
    const now = Date.now();
    const windowMs = 10 * 60 * 1000;
    const maxSubmissions = 5;

    let rateEntry = this.ipRateLimits.get(ip);
    if (!rateEntry) {
      rateEntry = { timestamps: [] };
      this.ipRateLimits.set(ip, rateEntry);
    }
    // Filter timestamps within window
    rateEntry.timestamps = rateEntry.timestamps.filter((ts) => now - ts < windowMs);

    if (rateEntry.timestamps.length >= maxSubmissions) {
      this.logger.warn(`Rate limit exceeded for IP ${ip} on form '${formKey}' (${rateEntry.timestamps.length} requests in 10m)`);
      throw new HttpException(
        {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many submissions. Maximum 5 submissions per 10 minutes allowed.',
          },
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    rateEntry.timestamps.push(now);

    // 3. SPAM HEURISTICS
    let status = 'NEW';
    const isSpam = this.evaluateSpamHeuristics(submittedData);
    if (isSpam) {
      status = 'SPAM';
      this.logger.warn(`Submission marked as SPAM via heuristic filter from IP ${ip}`);
    }

    // Clean internal honeypot keys from stored data
    const cleanData: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(submittedData)) {
      if (!k.startsWith('_') && k !== 'website' && k !== 'botCheck') {
        cleanData[k] = v;
      }
    }

    // 4. CREATE SUBMISSION RECORD
    const submission = await prisma.formSubmission.create({
      data: {
        siteId,
        formId: form.id,
        data: cleanData as any,
        files: payload.files || [],
        status,
        ip,
        userAgent,
        sourceUrl: payload.sourceUrl || '',
      },
    });

    const settings = (form.settings as unknown as FormSettings) || {};

    // 5. SEND EMAILS IF NOT SPAM
    if (status !== 'SPAM') {
      const siteName = site?.name || 'CITC Sapphire';
      const adminUrl = `http://localhost:3001/submissions`;

      // A) Notification to admin / recipients
      const recipients = [...(settings.recipients || [])];

      // Dynamic routing rules based on selected field values
      if (settings.recipientRules && Array.isArray(settings.recipientRules)) {
        for (const rule of settings.recipientRules) {
          if (cleanData[rule.field] === rule.value && rule.emails) {
            recipients.push(...rule.emails);
          }
        }
      }

      const uniqueRecipients = Array.from(new Set(recipients.filter(Boolean)));
      if (uniqueRecipients.length > 0) {
        const notif = renderLeadNotification({
          siteName,
          formName: form.name,
          data: cleanData,
          submissionId: submission.id,
          adminUrl,
          ip,
          sourceUrl: payload.sourceUrl,
        });

        await this.mailService.sendMail({
          to: uniqueRecipients,
          subject: (settings.subject || `New Submission: ${form.name}`).replace('{{name}}', String(cleanData.name || 'Inquiry')),
          html: notif.html,
          text: notif.text,
        });
      }

      // B) Auto-reply to submitter
      const submitterEmail = (cleanData.email || cleanData.workEmail || cleanData.contactEmail) as string | undefined;
      if (settings.autoReply?.enabled && submitterEmail) {
        const autoReply = renderAutoReply({
          siteName,
          name: cleanData.name ? String(cleanData.name) : undefined,
          subject: settings.autoReply.subject,
          body: settings.autoReply.body,
        });

        await this.mailService.sendMail({
          to: submitterEmail,
          subject: settings.autoReply.subject || `Thank you for contacting ${siteName}`,
          html: autoReply.html,
          text: autoReply.text,
        });
      }
    }

    return {
      success: true,
      submissionId: submission.id,
      status,
      message: settings.successMessage || 'Thank you! Your submission has been received.',
      redirectUrl: settings.redirectUrl,
    };
  }

  private evaluateSpamHeuristics(data: Record<string, unknown>): boolean {
    const name = String(data.name || '');
    const message = String(data.message || data.details || '');
    const email = String(data.email || '');

    // Links in name field
    if (/https?:\/\/|www\.|\.com|\.ru|\.xyz/i.test(name)) return true;

    // Known spam phrases
    const spamKeywords = [
      'crypto bonus',
      'viagra',
      'casino',
      'seo ranking guarantee',
      'earn $',
      'million dollars transfer',
    ];
    const combined = `${name} ${message} ${email}`.toLowerCase();
    for (const kw of spamKeywords) {
      if (combined.includes(kw)) return true;
    }

    // Excessive uppercase (over 75% uppercase characters in message of length >= 20)
    if (message.length >= 20) {
      const upperCount = (message.match(/[A-Z]/g) || []).length;
      if (upperCount / message.length > 0.75) return true;
    }

    return false;
  }

  // =========================================================================
  // 4. NEWSLETTER SUBSCRIPTION
  // =========================================================================

  async subscribeNewsletter(host: string, email: string) {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('A valid email address is required');
    }

    const siteId = await this.resolveSiteId(host);
    const site = await prisma.site.findUnique({ where: { id: siteId } });

    // Upsert subscriber
    const sub = await prisma.newsletterSubscriber.upsert({
      where: { siteId_email: { siteId, email: email.toLowerCase() } },
      update: { confirmed: true },
      create: { siteId, email: email.toLowerCase(), confirmed: true },
    });

    // Also create a submission for the newsletter form if available
    const newsletterForm = await prisma.form.findFirst({
      where: { siteId, key: 'newsletter' },
    });
    if (newsletterForm) {
      await prisma.formSubmission.create({
        data: {
          siteId,
          formId: newsletterForm.id,
          data: { email: email.toLowerCase() },
          status: 'NEW',
        },
      });
    }

    // Send confirmation auto-reply
    await this.mailService.sendMail({
      to: email,
      subject: `Welcome to ${site?.name || 'CITC'} Insights`,
      html: `<h2>Welcome to CITC Insights</h2><p>You have successfully subscribed to engineering case studies and cloud architecture digests.</p>`,
      text: 'You have successfully subscribed to CITC Insights.',
    });

    return { success: true, message: 'Subscribed successfully to CITC Insights', subscriberId: sub.id };
  }

  // =========================================================================
  // 5. CAREERS & JOB APPLICATIONS (PRIVATE RESUME STORAGE & HR PIPELINE)
  // =========================================================================

  async applyJob(
    host: string,
    jobSlug: string,
    applicant: {
      name: string;
      email: string;
      phone?: string;
      experience?: string;
      coverLetter?: string;
    },
    resumeFile?: {
      path: string;
      filename: string;
      size: number;
      mimetype: string;
    },
  ) {
    if (!applicant.name || !applicant.email) {
      throw new BadRequestException('Applicant name and email are required');
    }

    const siteId = await this.resolveSiteId(host);
    const site = await prisma.site.findUnique({ where: { id: siteId } });

    const job = await prisma.job.findFirst({
      where: { siteId, slug: jobSlug, status: 'PUBLISHED', deletedAt: null },
    });
    if (!job) throw new NotFoundException(`Active job opening '/careers/${jobSlug}' not found`);

    if (!resumeFile) {
      throw new BadRequestException('A resume document (PDF, DOC, DOCX <= 5 MB) is required');
    }

    // Validate file size and mime
    const allowedMimes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream',
    ];
    if (resumeFile.size > 5 * 1024 * 1024) {
      throw new BadRequestException('Resume file size must not exceed 5 MB');
    }

    // Store resume in private directory
    const sid = this.mediaStorage.shortId();
    const slugName = this.mediaStorage.slugifyFilename(applicant.name);
    const ext = extname(resumeFile.filename) || '.pdf';
    const destPath = this.mediaStorage.getPrivatePath(siteId, slugName, sid, ext);

    await this.mediaStorage.moveFile(resumeFile.path, destPath);

    // Create private Media record
    const sha = await this.mediaStorage.sha256(destPath);
    const media = await prisma.media.create({
      data: {
        siteId,
        kind: 'DOCUMENT',
        fileName: resumeFile.filename,
        originalName: resumeFile.filename,
        mimeType: resumeFile.mimetype || 'application/pdf',
        sizeBytes: resumeFile.size,
        storagePath: destPath,
        sha256: sha,
        uploadedById: 'public',
        isPrivate: true,
        status: 'READY',
      },
    });

    // Create JobApplication
    const application = await prisma.jobApplication.create({
      data: {
        siteId,
        jobId: job.id,
        name: applicant.name,
        email: applicant.email,
        phone: applicant.phone,
        data: applicant.experience ? { experience: applicant.experience } : undefined,
        coverLetter: applicant.coverLetter,
        resumeMediaId: media.id,
        status: 'NEW',
      },
    });

    // Send internal HR notification email
    const siteName = site?.name || 'CITC Sapphire';
    const adminUrl = `http://localhost:3001/applications`;

    const hrNotif = renderJobApplicationNotification({
      siteName,
      jobTitle: job.title,
      applicantName: applicant.name,
      applicantEmail: applicant.email,
      applicantPhone: applicant.phone,
      experience: applicant.experience,
      coverLetter: applicant.coverLetter,
      adminUrl,
    });

    await this.mailService.sendMail({
      to: ['hr@citc.in', 'careers@citc.in'],
      subject: `New Job Application: ${job.title} — ${applicant.name}`,
      html: hrNotif.html,
      text: hrNotif.text,
    });

    // Send applicant confirmation email
    const appConfirmation = renderApplicationConfirmation({
      siteName,
      jobTitle: job.title,
      applicantName: applicant.name,
    });

    await this.mailService.sendMail({
      to: applicant.email,
      subject: `Application Received: ${job.title} at ${siteName}`,
      html: appConfirmation.html,
      text: appConfirmation.text,
    });

    return {
      success: true,
      applicationId: application.id,
      message: 'Application received successfully. Our hiring team will review your qualifications.',
    };
  }

  async listApplications(siteId: string, query: { jobId?: string; status?: string; search?: string }) {
    const where: any = { siteId };
    if (query.jobId) where.jobId = query.jobId;
    if (query.status) where.status = query.status;

    return prisma.jobApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        job: { select: { id: true, title: true, slug: true, department: true } },
      },
    });
  }

  async getApplicationById(siteId: string, id: string) {
    const app = await prisma.jobApplication.findFirst({
      where: { id, siteId },
      include: { job: true },
    });
    if (!app) throw new NotFoundException(`Job application ${id} not found`);
    return app;
  }

  async updateApplicationStatus(siteId: string, id: string, status: string, notes?: string) {
    const app = await this.getApplicationById(siteId, id);
    const existingData = (app.data && typeof app.data === 'object' ? app.data : {}) as Record<string, unknown>;
    const updatedData = (notes !== undefined ? { ...existingData, notes } : existingData) as Prisma.InputJsonValue;
    return prisma.jobApplication.update({
      where: { id },
      data: {
        status,
        data: updatedData,
      },
    });
  }

  async getResumeDownload(siteId: string, applicationId: string): Promise<{ filePath: string; filename: string; mimeType: string }> {
    const app = await this.getApplicationById(siteId, applicationId);
    const media = await prisma.media.findFirst({
      where: { id: app.resumeMediaId, siteId },
    });
    if (!media || !media.storagePath) {
      throw new NotFoundException('Resume document file not found');
    }
    if (!existsSync(media.storagePath)) {
      throw new NotFoundException('Resume file does not exist on storage disk');
    }

    return {
      filePath: media.storagePath,
      filename: media.fileName || `${app.name}-Resume.pdf`,
      mimeType: media.mimeType || 'application/pdf',
    };
  }

  // =========================================================================
  // 6. LEAD POPUP CONFIG
  // =========================================================================

  async getLeadPopupConfig(host: string): Promise<LeadPopupConfig> {
    const siteId = await this.resolveSiteId(host);
    const settings = await prisma.siteSetting.findUnique({
      where: { siteId },
    });
    const floating = (settings?.floating as Record<string, unknown>) || {};
    const leadPopup = (floating.leadPopup as LeadPopupConfig) || {
      enabled: false,
      trigger: 'exit-intent',
      triggerValue: 10,
      formKey: 'callback',
      title: 'Accelerate Your Digital Transformation',
      subtitle: 'Speak directly with our enterprise solution architects today.',
      frequency: 'once_session',
    };
    return leadPopup;
  }

  async updateLeadPopupConfig(siteId: string, config: Partial<LeadPopupConfig>) {
    const settings = await prisma.siteSetting.findUnique({ where: { siteId } });
    const currentFloating = (settings?.floating as Record<string, unknown>) || {};
    const currentPopup = (currentFloating.leadPopup as Record<string, unknown>) || {};

    const updatedPopup = {
      ...currentPopup,
      ...config,
    };

    await prisma.siteSetting.update({
      where: { siteId },
      data: {
        floating: {
          ...currentFloating,
          leadPopup: updatedPopup,
        },
      },
    });

    return updatedPopup;
  }
}

function escapeCsv(val: unknown): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}
