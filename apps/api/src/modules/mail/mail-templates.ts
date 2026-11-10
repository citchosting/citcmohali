// apps/api/src/modules/mail/mail-templates.ts
import type {
  LeadNotificationData,
  AutoReplyData,
  JobApplicationNotificationData,
  ApplicationConfirmationData,
} from './mail.types.js';

function baseLayout(title: string, contentHtml: string, primaryColor = '#2563eb', siteName = 'CITC Sapphire'): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 24px; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; }
    .header { background: ${primaryColor}; padding: 24px 32px; color: #ffffff; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .content { padding: 32px; font-size: 15px; line-height: 1.6; color: #334155; }
    .table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px; }
    .table th, .table td { padding: 10px 14px; border-bottom: 1px solid #f1f5f9; text-align: left; }
    .table th { background: #f8fafc; color: #64748b; font-weight: 600; width: 35%; }
    .table td { color: #0f172a; word-break: break-word; }
    .button { display: inline-block; padding: 12px 24px; background: ${primaryColor}; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin-top: 16px; }
    .meta { font-size: 12px; color: #94a3b8; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 16px; }
    .footer { padding: 20px 32px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${siteName}</h1>
    </div>
    <div class="content">
      ${contentHtml}
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} ${siteName}. Automated system notification.
    </div>
  </div>
</body>
</html>`;
}

export function renderLeadNotification(data: LeadNotificationData): { html: string; text: string } {
  const fields = Object.entries(data.data)
    .filter(([key]) => !key.startsWith('_')) // skip hidden honeypot keys
    .map(
      ([key, val]) => `<tr>
        <th>${escapeHtml(key)}</th>
        <td>${escapeHtml(typeof val === 'object' ? JSON.stringify(val) : String(val))}</td>
      </tr>`,
    )
    .join('');

  const contentHtml = `
    <h2 style="margin-top:0; color:#0f172a; font-size: 18px;">New Submission: ${escapeHtml(data.formName)}</h2>
    <p style="color:#64748b; font-size: 14px;">A new form submission was received on ${escapeHtml(data.siteName)}.</p>

    <table class="table">
      ${fields}
    </table>

    <div style="text-align: center; margin: 28px 0;">
      <a href="${data.adminUrl}" class="button" target="_blank">View in Admin Panel</a>
    </div>

    <div class="meta">
      <strong>Submission ID:</strong> ${escapeHtml(data.submissionId)}<br>
      ${data.sourceUrl ? `<strong>Source URL:</strong> ${escapeHtml(data.sourceUrl)}<br>` : ''}
      ${data.ip ? `<strong>IP Address:</strong> ${escapeHtml(data.ip)}` : ''}
    </div>
  `;

  const text = `New Submission: ${data.formName}\nSite: ${data.siteName}\nSubmission ID: ${data.submissionId}\n\n` +
    Object.entries(data.data).map(([k, v]) => `${k}: ${v}`).join('\n') +
    `\n\nView in admin: ${data.adminUrl}`;

  return {
    html: baseLayout(`New Submission: ${data.formName}`, contentHtml, data.primaryColor, data.siteName),
    text,
  };
}

export function renderAutoReply(data: AutoReplyData): { html: string; text: string } {
  const name = data.name || 'Valued Customer';
  const customBody = data.body
    ? data.body.replace(/\{\{name\}\}/gi, name)
    : `Thank you for reaching out to ${data.siteName}. We have received your inquiry and our engineering team will get back to you within 1 business day.`;

  const formattedBody = customBody
    .split('\n\n')
    .map((p) => `<p style="margin-bottom: 14px;">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

  const contentHtml = `
    <h2 style="margin-top:0; color:#0f172a; font-size: 18px;">Thank You for Connecting</h2>
    ${formattedBody}
    <p style="color: #64748b; font-size: 13px; margin-top: 24px;">
      Warm regards,<br>
      <strong>The ${escapeHtml(data.siteName)} Team</strong>
    </p>
  `;

  return {
    html: baseLayout(data.subject || 'Thank you for reaching out', contentHtml, data.primaryColor, data.siteName),
    text: customBody,
  };
}

export function renderJobApplicationNotification(data: JobApplicationNotificationData): { html: string; text: string } {
  const contentHtml = `
    <h2 style="margin-top:0; color:#0f172a; font-size: 18px;">New Job Application: ${escapeHtml(data.jobTitle)}</h2>
    <p style="color:#64748b; font-size: 14px;">A new candidate applied for <strong>${escapeHtml(data.jobTitle)}</strong>.</p>

    <table class="table">
      <tr><th>Candidate Name</th><td>${escapeHtml(data.applicantName)}</td></tr>
      <tr><th>Email Address</th><td><a href="mailto:${escapeHtml(data.applicantEmail)}">${escapeHtml(data.applicantEmail)}</a></td></tr>
      ${data.applicantPhone ? `<tr><th>Phone</th><td>${escapeHtml(data.applicantPhone)}</td></tr>` : ''}
      ${data.experience ? `<tr><th>Experience</th><td>${escapeHtml(data.experience)}</td></tr>` : ''}
      ${data.coverLetter ? `<tr><th>Cover Letter</th><td>${escapeHtml(data.coverLetter)}</td></tr>` : ''}
    </table>

    <div style="text-align: center; margin: 28px 0;">
      <a href="${data.adminUrl}" class="button" target="_blank">Review Application in HR Pipeline</a>
    </div>
  `;

  const text = `New Job Application: ${data.jobTitle}\nApplicant: ${data.applicantName} (${data.applicantEmail})\nReview at: ${data.adminUrl}`;

  return {
    html: baseLayout(`Application: ${data.jobTitle} - ${data.applicantName}`, contentHtml, data.primaryColor, data.siteName),
    text,
  };
}

export function renderApplicationConfirmation(data: ApplicationConfirmationData): { html: string; text: string } {
  const contentHtml = `
    <h2 style="margin-top:0; color:#0f172a; font-size: 18px;">Application Received: ${escapeHtml(data.jobTitle)}</h2>
    <p>Dear ${escapeHtml(data.applicantName)},</p>
    <p>Thank you for applying for the <strong>${escapeHtml(data.jobTitle)}</strong> position at ${escapeHtml(data.siteName)}.</p>
    <p>Our talent acquisition team will review your qualifications and experience. If your profile matches our requirements, we will reach out regarding next steps.</p>
    <p style="color: #64748b; font-size: 13px; margin-top: 24px;">
      Best regards,<br>
      <strong>CITC Talent Acquisition Team</strong>
    </p>
  `;

  return {
    html: baseLayout(`Application Confirmation: ${data.jobTitle}`, contentHtml, data.primaryColor, data.siteName),
    text: `Dear ${data.applicantName},\n\nThank you for applying for the ${data.jobTitle} role at ${data.siteName}. We have received your application.`,
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
