// apps/api/test/verify-phase7.mjs
import assert from 'node:assert';

const API_BASE = 'http://localhost:4000';
const WEB_BASE = 'http://localhost:3000';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const json = await res.json().catch(() => null);
  let data = json;
  if (json && typeof json === 'object' && 'data' in json && !('status' in json)) {
    data = json.data;
  }
  return { status: res.status, ok: res.ok, data, raw: json, headers: res.headers };
}

async function runPhase7Verification() {
  console.log('🚀 [PHASE 7 ACCEPTANCE VERIFICATION] Starting automated test suite...\n');

  // STEP 1: Admin Authentication
  console.log('Step 1: Authenticating Super Admin...');
  const loginRes = await request('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@citc.in', password: 'CitcAdmin@2026!' }),
  });
  assert.strictEqual(loginRes.status, 200, `Admin login failed: ${JSON.stringify(loginRes.data)}`);
  const adminToken = loginRes.data.accessToken;
  const adminAuthHeaders = {
    Authorization: `Bearer ${adminToken}`,
    'X-Site-Host': 'localhost',
  };
  console.log('   ✅ Super Admin authenticated.\n');

  // STEP 2: SEO Audit Endpoint
  console.log('Step 2: Checking SEO Audit API (GET /admin/seo/audit)...');
  const auditRes = await request('/admin/seo/audit', {
    headers: adminAuthHeaders,
  });
  assert.strictEqual(auditRes.status, 200, `SEO audit failed: ${JSON.stringify(auditRes.data)}`);
  assert(typeof auditRes.data.score === 'number', 'Expected numeric SEO score');
  assert(auditRes.data.totals.pages > 0, 'Expected positive page count');
  assert(auditRes.data.totals.services > 0, 'Expected positive services count');
  console.log(`   ✅ SEO Audit returned Site Health Score: ${auditRes.data.score}/100`);
  console.log(`   ✅ Audited ${auditRes.data.totals.pages} pages, ${auditRes.data.totals.services} services, ${auditRes.data.totals.posts} posts.\n`);

  // STEP 3: Redirects CRUD & Public Resolution
  console.log('Step 3: Testing Redirects Manager & hit counter...');
  const uniqueFrom = `/old-legacy-portal-${Date.now()}`;
  const targetTo = '/services/cloud-migration';

  // Create redirect rule
  const createRedirectRes = await request('/admin/redirects', {
    method: 'POST',
    headers: adminAuthHeaders,
    body: JSON.stringify({
      from: uniqueFrom,
      to: targetTo,
      code: 301,
      isActive: true,
    }),
  });
  assert.strictEqual(createRedirectRes.status, 201, `Create redirect failed: ${JSON.stringify(createRedirectRes.data)}`);
  const redirectId = createRedirectRes.data.id;
  console.log(`   ✅ Created 301 redirect rule: "${uniqueFrom}" -> "${targetTo}" (ID: ${redirectId})`);

  // Public resolution test
  const resolveRes = await request(`/public/redirect?path=${encodeURIComponent(uniqueFrom)}&host=localhost`);
  assert.strictEqual(resolveRes.status, 200);
  assert.strictEqual(resolveRes.data.to, targetTo);
  assert.strictEqual(resolveRes.data.code, 301);
  console.log('   ✅ Public redirect resolved correctly with destination and 301 status.');

  // Check 404 Logging
  console.log('\nStep 4: Testing 404 missing path logging...');
  const missingPath = `/non-existent-broken-link-${Date.now()}`;
  const log404Res = await request('/public/404-log?host=localhost', {
    method: 'POST',
    body: JSON.stringify({ path: missingPath, referrer: 'https://google.com' }),
  });
  assert.strictEqual(log404Res.status, 201, `Log 404 failed: ${JSON.stringify(log404Res.data)}`);

  const list404Res = await request('/admin/not-found-logs', {
    headers: adminAuthHeaders,
  });
  assert.strictEqual(list404Res.status, 200);
  const foundLog = list404Res.data.find((l) => l.path === missingPath);
  assert(foundLog, `Missing 404 path not logged: ${missingPath}`);
  assert.strictEqual(foundLog.hits, 1);
  console.log(`   ✅ 404 path successfully recorded in admin not-found log: ${missingPath}\n`);

  // STEP 5: Acceptance Check — /sitemap.xml lists only published, indexable URLs
  console.log('Step 5: Verifying /sitemap.xml protocol & indexable content...');
  const sitemapRes = await fetch(`${WEB_BASE}/sitemap.xml`, {
    headers: { host: 'localhost:3000' },
  });
  assert.strictEqual(sitemapRes.status, 200, `Sitemap failed with status ${sitemapRes.status}`);
  const sitemapXml = await sitemapRes.text();
  assert(sitemapXml.includes('<urlset'), 'Sitemap must contain <urlset>');
  assert(sitemapXml.includes('<loc>'), 'Sitemap must contain <loc>');
  assert(sitemapXml.includes('/services/'), 'Sitemap must include published services');
  assert(sitemapXml.includes('/case-studies/'), 'Sitemap must include published projects');
  assert(sitemapXml.includes('/blog/'), 'Sitemap must include published blog posts');
  console.log('   ✅ /sitemap.xml returned valid XML containing published, indexable URLs.');

  // STEP 6: Acceptance Check — A non-primary domain serves Disallow: / in robots.txt
  console.log('\nStep 6: Verifying robots.txt (primary vs non-primary domain)...');

  // Primary domain
  const primaryRobotsRes = await fetch(`${WEB_BASE}/robots.txt`, {
    headers: { host: 'localhost:3000' },
  });
  assert.strictEqual(primaryRobotsRes.status, 200);
  const primaryRobotsTxt = await primaryRobotsRes.text();
  assert(primaryRobotsTxt.includes('User-agent: *'), 'Primary robots.txt must define general user agent');
  assert(primaryRobotsTxt.includes('Sitemap:'), 'Primary robots.txt must include Sitemap reference');
  assert(primaryRobotsTxt.includes('GPTBot'), 'Primary robots.txt must include AI crawler directives');
  console.log('   ✅ Primary domain (localhost) serves standard robots.txt with AI crawlers and Sitemap.');

  // Non-primary / secondary domain
  const secondaryRobotsRes = await fetch(`${WEB_BASE}/robots.txt`, {
    headers: { host: 'site2.localhost:3000' },
  });
  assert.strictEqual(secondaryRobotsRes.status, 200);
  const secondaryRobotsTxt = await secondaryRobotsRes.text();
  assert(
    secondaryRobotsTxt.includes('Disallow: /'),
    `Non-primary domain must serve Disallow: /, got:\n${secondaryRobotsTxt}`,
  );
  console.log('   ✅ Non-primary domain (site2.localhost) strictly serves "Disallow: /".');

  // STEP 7: Acceptance Check — /llms.txt updates after publishing a post
  console.log('\nStep 7: Verifying /llms.txt updates dynamically upon publishing content...');
  const initialLlmsRes = await fetch(`${WEB_BASE}/llms.txt`, {
    headers: { host: 'localhost:3000' },
  });
  assert.strictEqual(initialLlmsRes.status, 200);
  const initialLlmsTxt = await initialLlmsRes.text();
  assert(initialLlmsTxt.includes('# CITC'), 'llms.txt must have site name heading');
  assert(initialLlmsTxt.includes('## Services'), 'llms.txt must have Services section');

  // Create and publish a new post
  const testPostSlug = `quantum-edge-computing-${Date.now()}`;
  const testPostTitle = `Quantum Edge Computing Architecture ${Date.now()}`;
  const createPostRes = await request('/admin/posts', {
    method: 'POST',
    headers: adminAuthHeaders,
    body: JSON.stringify({
      title: testPostTitle,
      slug: testPostSlug,
      excerpt: 'Comprehensive blueprint for quantum-resistant cryptographic edge computing.',
      tldr: 'Quantum-resistant cryptographic edge computing reduces centralized key exposure.',
      body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Quantum edge computing details.' }] }] },
      status: 'PUBLISHED',
      publishedAt: new Date().toISOString(),
      readingTime: 4,
    }),
  });
  assert.strictEqual(createPostRes.status, 201, `Failed to create test post: ${JSON.stringify(createPostRes.data)}`);
  console.log(`   ✅ Published new post: "${testPostTitle}" (slug: ${testPostSlug})`);

  // Verify /llms.txt reflects the newly published post
  const updatedLlmsRes = await fetch(`${WEB_BASE}/llms.txt`, {
    headers: { host: 'localhost:3000' },
  });
  assert.strictEqual(updatedLlmsRes.status, 200);
  const updatedLlmsTxt = await updatedLlmsRes.text();
  assert(
    updatedLlmsTxt.includes(testPostSlug) || updatedLlmsTxt.includes(testPostTitle),
    '/llms.txt did not reflect the newly published post!',
  );
  console.log('   ✅ /llms.txt dynamically updated with the newly published post!');

  // Also check /llms-full.txt
  const fullLlmsRes = await fetch(`${WEB_BASE}/llms-full.txt`, {
    headers: { host: 'localhost:3000' },
  });
  assert.strictEqual(fullLlmsRes.status, 200);
  const fullLlmsTxt = await fullLlmsRes.text();
  assert(fullLlmsTxt.includes('Mohali'), 'llms-full.txt must contain corporate headquarters info');
  console.log('   ✅ /llms-full.txt returned comprehensive AI knowledge base.');

  console.log('\n🎉 [PHASE 7 ACCEPTANCE VERIFICATION] ALL ACCEPTANCE CRITERIA PASSED! 🚀\n');
}

runPhase7Verification().catch((err) => {
  console.error('\n❌ Phase 7 Acceptance Test FAILED:', err);
  process.exit(1);
});
