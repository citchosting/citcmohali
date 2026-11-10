// apps/api/src/modules/mail/mail.types.ts

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
}

export interface LeadNotificationData {
  siteName: string;
  formName: string;
  data: Record<string, unknown>;
  submissionId: string;
  adminUrl: string;
  primaryColor?: string;
  ip?: string;
  sourceUrl?: string;
}

export interface AutoReplyData {
  siteName: string;
  name?: string;
  subject?: string;
  body?: string;
  primaryColor?: string;
}

export interface JobApplicationNotificationData {
  siteName: string;
  jobTitle: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  experience?: string;
  coverLetter?: string;
  resumeDownloadUrl?: string;
  adminUrl: string;
  primaryColor?: string;
}

export interface ApplicationConfirmationData {
  siteName: string;
  jobTitle: string;
  applicantName: string;
  primaryColor?: string;
}

