// apps/api/src/modules/mail/mail.service.ts
import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { loadConfig } from '@citc/config';
import type { SendMailOptions } from './mail.types.js';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter;

  constructor() {
    const config = loadConfig();

    const transportOptions: Record<string, unknown> = {
      host: config.SMTP_HOST || 'localhost',
      port: config.SMTP_PORT || 1025,
      secure: config.SMTP_SECURE || false,
    };

    if (config.SMTP_USER && config.SMTP_PASS) {
      transportOptions.auth = {
        user: config.SMTP_USER,
        pass: config.SMTP_PASS,
      };
    }

    this.transporter = nodemailer.createTransport(transportOptions as any);
    this.logger.log(`MailService initialized with SMTP ${config.SMTP_HOST}:${config.SMTP_PORT} (secure=${config.SMTP_SECURE})`);
  }

  async sendMail(options: SendMailOptions): Promise<{ success: boolean; messageId?: string }> {
    const config = loadConfig();
    const from = options.from || config.MAIL_FROM || 'CITC <noreply@citc.in>';

    try {
      const info = await this.transporter.sendMail({
        from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        replyTo: options.replyTo,
      });

      this.logger.log(`Email sent successfully: id=${info.messageId} to=${Array.isArray(options.to) ? options.to.join(',') : options.to} subject="${options.subject}"`);
      return { success: true, messageId: info.messageId };
    } catch (err) {
      this.logger.error(`Failed to send email to ${options.to}: ${String(err)}`, err instanceof Error ? err.stack : undefined);
      return { success: false };
    }
  }
}
