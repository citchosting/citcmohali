// apps/api/test/verify-phase6.mjs
import assert from 'node:assert';

const API_BASE = 'http://localhost:4000';
const WEB_BASE = 'http://localhost:3000';
const MAILPIT_BASE = 'http://localhost:8025';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const json = await res.json().catch(() => null);
  // Only unwrap if it is an API envelope where data is the top-level payload and not a form submission data column
  let data = json;
  if (json && typeof json === 'object' && 'data' in json && !('formId' in json) && !('status' in json)) {
    data = json.data;
  }
  return { status: res.status, ok: res.ok, data, raw: json, headers: res.headers };
}

async function requestWeb(path) {
  const res = await fetch(`${WEB_BASE}${path}`);
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

async function getMailpitMessages() {
  try {
    const res = await fetch(`${MAILPIT_BASE}/api/v1/messages`);
    if (res.ok) {
      const json = await res.json();
      return json.messages || [];
    }
  } catch (err) {
    console.warn('Could not query Mailpit:', err.message);
  }
  return [];
}

async function runPhase6Verification() {
  console.log('🚀 [PHASE 6 ACCEPTANCE VERIFICATION] Starting automated test suite...\n');

  // STEP 1: Admin Logins (Super Admin & Editor)
  console.log('Step 1: Authenticating Super Admin & Editor...');
  const adminLoginRes = await request('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@citc.in', password: 'CitcAdmin@2026!' }),
  });
  assert.strictEqual(adminLoginRes.status, 200, `Admin login failed: ${JSON.stringify(adminLoginRes.data)}`);
  const adminToken = adminLoginRes.data.accessToken;
  const siteId = adminLoginRes.data.user.memberships[0]?.siteId || 'citc-main';
  const adminAuthHeaders = {
    Authorization: `Bearer ${adminToken}`,
    'X-Site-Id': siteId,
  };
  console.log('   ✅ Super Admin logged in successfully.');

  const editorLoginRes = await request('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'editor@citc.in', password: 'CitcEditor@2026!' }),
  });
  assert.strictEqual(editorLoginRes.status, 200, `Editor login failed: ${JSON.stringify(editorLoginRes.data)}`);
  const editorToken = editorLoginRes.data.accessToken;
  const editorAuthHeaders = {
    Authorization: `Bearer ${editorToken}`,
    'X-Site-Id': siteId,
  };
  console.log('   ✅ Editor logged in successfully.\n');

  // Clear or snapshot Mailpit state
  const initialMailCount = (await getMailpitMessages()).length;
  console.log(`   📧 Mailpit initial message count: ${initialMailCount}\n`);

  // STEP 2: Contact Form Submission & Email Delivery
  console.log('Step 2: Submitting public Contact Form...');
  const testContactEmail = `priya.sharma.${Date.now().toString().slice(-4)}@example.com`;
  const contactSubmitRes = await request('/public/forms/contact/submit?host=localhost', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        name: 'Priya Sharma',
        email: testContactEmail,
        phone: '+91 98765 43210',
        company: 'Sharma Global Enterprises',
        service: 'web-cloud',
        message: 'Looking for enterprise microservices architecture and cloud modernization.',
        consent: true,
      },
      sourceUrl: 'http://localhost:3000/contact',
    }),
  });
  assert.strictEqual(contactSubmitRes.status, 200, `Contact form submit failed: ${JSON.stringify(contactSubmitRes.data)}`);
  assert.strictEqual(contactSubmitRes.data.success, true);
  const submissionId = contactSubmitRes.data.submissionId;
  console.log(`   ✅ Contact form submission created: ID ${submissionId}`);

  // STEP 3: Verify in Admin Submissions Inbox
  console.log('\nStep 3: Verifying submission in Admin Inbox & testing status update...');
  const inboxRes = await request(`/admin/submissions/${submissionId}`, {
    headers: adminAuthHeaders,
  });
  assert.strictEqual(inboxRes.status, 200, `Get submission failed: ${JSON.stringify(inboxRes.data)}`);
  assert.strictEqual(inboxRes.data.status, 'NEW');
  assert.strictEqual(inboxRes.data.data.name, 'Priya Sharma');
  console.log('   ✅ Submission verified in admin inbox with status NEW.');

  // Update status to QUALIFIED
  const updateStatusRes = await request(`/admin/submissions/${submissionId}/status`, {
    method: 'PATCH',
    headers: adminAuthHeaders,
    body: JSON.stringify({ status: 'QUALIFIED' }),
  });
  assert.strictEqual(updateStatusRes.status, 200);
  assert.strictEqual(updateStatusRes.data.status, 'QUALIFIED');
  console.log('   ✅ Submission status successfully updated to QUALIFIED.');

  // Test CSV export
  const csvRes = await fetch(`${API_BASE}/admin/submissions/export.csv`, {
    headers: adminAuthHeaders,
  });
  assert.strictEqual(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert(csvText.includes('Priya Sharma'), 'CSV export should contain candidate name');
  assert(csvText.includes('QUALIFIED'), 'CSV export should contain updated status');
  console.log('   ✅ Submissions CSV export verified with tabular data.\n');

  // STEP 4: Verify Both Emails in Mailpit
  console.log('Step 4: Verifying dual email delivery in Mailpit (http://localhost:8025)...');
  await new Promise((r) => setTimeout(r, 1200)); // allow SMTP flush
  const currentMessages = await getMailpitMessages();
  assert(currentMessages.length >= initialMailCount + 2, `Expected at least 2 new emails in Mailpit, found ${currentMessages.length - initialMailCount}`);

  const notifEmail = currentMessages.find((m) =>
    (m.To && m.To.some((to) => to.Address.includes('sales@citc.in') || to.Address.includes('contact@citc.in'))) &&
    m.Subject.includes('Contact'),
  );
  assert(notifEmail, 'Lead notification email to recipients not found in Mailpit');
  console.log(`   ✅ [Mailpit] Lead notification email found: "${notifEmail.Subject}" -> ${notifEmail.To.map(t => t.Address).join(', ')}`);

  const autoReplyEmail = currentMessages.find((m) =>
    m.To && m.To.some((to) => to.Address.includes(testContactEmail)),
  );
  assert(autoReplyEmail, `Auto-reply email to ${testContactEmail} not found in Mailpit`);
  console.log(`   ✅ [Mailpit] Auto-reply confirmation found: "${autoReplyEmail.Subject}" -> ${testContactEmail}\n`);

  // STEP 5: Spam Honeypot Rejection
  console.log('Step 5: Testing spam honeypot rejection...');
  const honeypotRes = await request('/public/forms/contact/submit?host=localhost', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        name: 'Spam Bot',
        email: 'spammer@botnet.ru',
        message: 'Cheap crypto bonuses and links',
      },
      _hp: 'I am a hidden bot input', // Honeypot trap triggered
    }),
  });
  assert.strictEqual(honeypotRes.status, 400, `Honeypot submission should be rejected with 400: ${JSON.stringify(honeypotRes.data)}`);
  assert.strictEqual(honeypotRes.data.error?.code, 'SPAM_REJECTED');
  console.log('   ✅ Spam honeypot submission rejected strictly with HTTP 400 SPAM_REJECTED.\n');

  // STEP 6: Job Application with Private Resume
  console.log('Step 6: Testing Job Application with private resume upload...');
  // Find or create active job
  const jobsRes = await request('/public/collections/jobs?host=localhost');
  assert.strictEqual(jobsRes.status, 200);
  const jobs = Array.isArray(jobsRes.data) ? jobsRes.data : [];
  let jobSlug = jobs[0]?.slug;

  if (!jobSlug) {
    const createJob = await request('/admin/jobs', {
      method: 'POST',
      headers: adminAuthHeaders,
      body: JSON.stringify({
        title: 'Senior Cloud Platform Architect',
        slug: `cloud-architect-${Date.now().toString().slice(-4)}`,
        department: 'Infrastructure',
        location: 'Mohali / Remote',
        type: 'Full-time',
        experience: '6-10 years',
        description: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Lead cloud platform architecture.' }] }] },
        status: 'PUBLISHED',
      }),
    });
    jobSlug = createJob.data.slug;
  }

  // Submit Job Application with fake PDF resume using FormData
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  const fakePdfContent = '%PDF-1.4\n1 0 obj\n<<\n/Title (Sample Resume Rohan Verma)\n>>\nendobj\ntrailer\n<<\n>>\n%%EOF';

  let multipartBody = '';
  multipartBody += `--${boundary}\r\n`;
  multipartBody += `Content-Disposition: form-data; name="name"\r\n\r\n`;
  multipartBody += `Rohan Verma\r\n`;

  multipartBody += `--${boundary}\r\n`;
  multipartBody += `Content-Disposition: form-data; name="email"\r\n\r\n`;
  multipartBody += `rohan.verma@example.com\r\n`;

  multipartBody += `--${boundary}\r\n`;
  multipartBody += `Content-Disposition: form-data; name="phone"\r\n\r\n`;
  multipartBody += `+91 99887 76655\r\n`;

  multipartBody += `--${boundary}\r\n`;
  multipartBody += `Content-Disposition: form-data; name="experience"\r\n\r\n`;
  multipartBody += `7 years enterprise cloud infrastructure\r\n`;

  multipartBody += `--${boundary}\r\n`;
  multipartBody += `Content-Disposition: form-data; name="coverLetter"\r\n\r\n`;
  multipartBody += `Passionate about Kubernetes and high-throughput systems.\r\n`;

  multipartBody += `--${boundary}\r\n`;
  multipartBody += `Content-Disposition: form-data; name="resume"; filename="Rohan-Verma-Resume.pdf"\r\n`;
  multipartBody += `Content-Type: application/pdf\r\n\r\n`;
  multipartBody += fakePdfContent + '\r\n';
  multipartBody += `--${boundary}--\r\n`;

  const applyRes = await fetch(`${API_BASE}/public/careers/${jobSlug}/apply?host=localhost`, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  const applyJson = await applyRes.json();
  assert.strictEqual(applyRes.status, 201, `Job application failed: ${JSON.stringify(applyJson)}`);
  const applicationId = applyJson.applicationId || applyJson.data?.applicationId;
  console.log(`   ✅ Job application submitted: ID ${applicationId}\n`);

  // STEP 7: Resume Download Permission Enforcement
  console.log('Step 7: Testing permission enforcement on private resume download...');

  // Test A: Unauthenticated user -> 401
  const unauthRes = await fetch(`${API_BASE}/admin/applications/${applicationId}/resume`);
  assert.strictEqual(unauthRes.status, 401, `Unauthenticated download should return 401, got ${unauthRes.status}`);
  console.log('   ✅ [HTTP 401] Unauthenticated download strictly rejected.');

  // Test B: Editor user without applications.read permission -> 403 Forbidden
  const editorRes = await fetch(`${API_BASE}/admin/applications/${applicationId}/resume`, {
    headers: editorAuthHeaders,
  });
  assert.strictEqual(editorRes.status, 403, `User without permissions should return 403, got ${editorRes.status}`);
  console.log('   ✅ [HTTP 403] Unauthorized user (Editor) strictly forbidden from downloading candidate resume.');

  // Test C: Super Admin (with applications.read) -> 200 OK + PDF stream
  const authorizedRes = await fetch(`${API_BASE}/admin/applications/${applicationId}/resume`, {
    headers: adminAuthHeaders,
  });
  assert.strictEqual(authorizedRes.status, 200, `Authorized download failed with status ${authorizedRes.status}`);
  const downloadedPdf = await authorizedRes.text();
  assert(downloadedPdf.includes('%PDF-1.4'), 'Downloaded file content should match original PDF');
  console.log('   ✅ [HTTP 200] Authorized user successfully downloaded resume PDF.\n');

  // STEP 8: Public Web Pages (Contact & Quote)
  console.log('Step 8: Verifying Next.js public pages render 200 OK...');
  const contactPage = await requestWeb('/contact');
  assert.strictEqual(contactPage.status, 200);
  assert(contactPage.text.includes('Send an Inquiry'), 'Contact page should render contact form');
  console.log('   ✅ [HTTP 200] /contact renders on-brand contact form.');

  const quotePage = await requestWeb('/quote');
  assert.strictEqual(quotePage.status, 200);
  assert(quotePage.text.includes('Request an Engineering Quote'), 'Quote page should render quote form');
  console.log('   ✅ [HTTP 200] /quote renders multi-step quote wizard.\n');

  // STEP 9: Newsletter & Lead Popup
  console.log('Step 9: Verifying Newsletter subscription & Lead Popup config...');
  const newsRes = await request('/public/newsletter/subscribe?host=localhost', {
    method: 'POST',
    body: JSON.stringify({ email: `subscriber.${Date.now()}@corporate.com` }),
  });
  assert.strictEqual(newsRes.status, 200);
  console.log('   ✅ Newsletter subscription endpoint verified.');

  const popupRes = await request('/public/lead-popup?host=localhost');
  assert.strictEqual(popupRes.status, 200);
  console.log('   ✅ Public lead popup endpoint verified.\n');

  console.log('🎉 [PHASE 6 ACCEPTANCE VERIFICATION] ALL 9 ACCEPTANCE CRITERIA PASSED! 🚀');
}

runPhase6Verification().catch((err) => {
  console.error('❌ Phase 6 Acceptance Test FAILED:', err);
  process.exit(1);
});
