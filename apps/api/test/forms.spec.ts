// apps/api/test/forms.spec.ts
import { describe, it, expect } from 'vitest';
import {
  renderLeadNotification,
  renderAutoReply,
  renderJobApplicationNotification,
  renderApplicationConfirmation,
} from '../src/modules/mail/mail-templates.js';

describe('Phase 6: Mail Templates & Forms Unit Suite', () => {
  it('renders lead notification HTML with escaped fields and admin URL', () => {
    const res = renderLeadNotification({
      siteName: 'CITC Sapphire',
      formName: 'Contact CITC',
      data: {
        name: 'John & Jane <Doe>',
        email: 'john@example.com',
        service: 'Cloud-Native Engineering',
      },
      submissionId: 'sub-12345',
      adminUrl: 'http://localhost:3001/submissions',
      ip: '192.168.1.1',
    });

    expect(res.html).toContain('New Submission: Contact CITC');
    expect(res.html).toContain('John &amp; Jane &lt;Doe&gt;');
    expect(res.html).toContain('Cloud-Native Engineering');
    expect(res.html).toContain('http://localhost:3001/submissions');
    expect(res.text).toContain('sub-12345');
  });

  it('renders auto-reply email with dynamic {{name}} replacement', () => {
    const res = renderAutoReply({
      siteName: 'CITC Sapphire',
      name: 'Alexander Pierce',
      subject: 'Inquiry Received',
      body: 'Hello {{name}},\n\nThank you for reaching out to us. We will respond promptly.',
    });

    expect(res.html).toContain('Hello Alexander Pierce');
    expect(res.text).toContain('Hello Alexander Pierce');
    expect(res.html).toContain('CITC Sapphire');
  });

  it('renders job application notification for HR review', () => {
    const res = renderJobApplicationNotification({
      siteName: 'CITC Main',
      jobTitle: 'Senior Cloud DevOps Architect',
      applicantName: 'Sarah Connor',
      applicantEmail: 'sarah@skynet-defense.com',
      applicantPhone: '+91 99999 88888',
      experience: '8 years',
      coverLetter: 'Excited to lead cloud platform transformation.',
      adminUrl: 'http://localhost:3001/applications',
    });

    expect(res.html).toContain('Senior Cloud DevOps Architect');
    expect(res.html).toContain('Sarah Connor');
    expect(res.html).toContain('sarah@skynet-defense.com');
    expect(res.html).toContain('+91 99999 88888');
    expect(res.html).toContain('http://localhost:3001/applications');
  });

  it('renders application confirmation for candidate', () => {
    const res = renderApplicationConfirmation({
      siteName: 'CITC Sapphire',
      jobTitle: 'Full-Stack Lead',
      applicantName: 'Vikram Malhotra',
    });

    expect(res.html).toContain('Full-Stack Lead');
    expect(res.html).toContain('Vikram Malhotra');
    expect(res.text).toContain('Vikram Malhotra');
  });
});

