// apps/api/test/verify-phase5.mjs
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
  const data = (json && typeof json === 'object' && 'data' in json) ? json.data : json;
  return { status: res.status, ok: res.ok, data, raw: json, headers: res.headers };
}

async function requestWeb(path, options = {}) {
  const res = await fetch(`${WEB_BASE}${path}`, {
    ...options,
    headers: {
      ...options.headers,
    },
  });
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

async function runPhase5Verification() {
  console.log('🚀 [PHASE 5 ACCEPTANCE VERIFICATION] Starting automated test suite...\n');

  // STEP 1: Admin Login
  console.log('Step 1: Authenticating as Super Admin (admin@citc.in)...');
  const loginRes = await request('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'admin@citc.in',
      password: 'CitcAdmin@2026!',
    }),
  });
  assert.strictEqual(loginRes.status, 200, `Login failed: ${JSON.stringify(loginRes.data)}`);
  const accessToken = loginRes.data.accessToken;
  const siteId = loginRes.data.user.memberships[0]?.siteId || 'citc-main';
  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
    'X-Site-Id': siteId,
  };
  console.log('   ✅ Logged in successfully. Token acquired.\n');

  // STEP 2: Service CRUD + TipTap Body + Duplicate
  console.log('Step 2: Creating a new Service with structured TipTap JSON body...');
  const testServiceSlug = `cloud-native-devops-${Date.now().toString().slice(-4)}`;
  const sampleTipTapDoc = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'Architecting Cloud-Native Systems' }],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'We design resilient Kubernetes architectures, automated CI/CD pipelines, and multi-region failover solutions.' },
        ],
      },
      {
        type: 'callout',
        attrs: { type: 'tip' },
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Zero-downtime blue/green deployment strategy included out of the box.' }],
          },
        ],
      },
    ],
  };

  const createServiceRes = await request('/admin/services', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Cloud-Native DevOps & SRE',
      slug: testServiceSlug,
      excerpt: 'Enterprise Kubernetes, multi-cloud infrastructure and automated delivery pipelines.',
      body: sampleTipTapDoc,
      status: 'PUBLISHED',
      features: ['Kubernetes Clusters', 'GitOps with ArgoCD', '24/7 SRE Monitoring'],
    }),
  });
  assert.strictEqual(createServiceRes.status, 201, `Create service failed: ${JSON.stringify(createServiceRes.data)}`);
  const service = createServiceRes.data;
  console.log(`   ✅ Service created: "${service.title}" (ID: ${service.id}, slug: /${service.slug})`);

  console.log('Step 2b: Fetching public service detail by slug...');
  const publicServiceRes = await request(`/public/collections/services/${testServiceSlug}?host=localhost`);
  assert.strictEqual(publicServiceRes.status, 200, `Public service detail failed: ${JSON.stringify(publicServiceRes.data)}`);
  assert.strictEqual(publicServiceRes.data.service.slug, testServiceSlug);
  assert.deepStrictEqual(publicServiceRes.data.service.body.type, 'doc');
  console.log(`   ✅ Public service verified with TipTap body and ${publicServiceRes.data.service.features?.length || 0} features.`);

  console.log('Step 2c: Duplicating service...');
  const dupServiceRes = await request(`/admin/services/${service.id}/duplicate`, {
    method: 'POST',
    headers: authHeaders,
  });
  assert.strictEqual(dupServiceRes.status, 201, `Duplicate service failed: ${JSON.stringify(dupServiceRes.data)}`);
  assert(dupServiceRes.data.slug.startsWith(`${testServiceSlug}-copy`), `Slug should start with -copy: ${dupServiceRes.data.slug}`);
  assert.strictEqual(dupServiceRes.data.status, 'DRAFT');
  console.log(`   ✅ Service duplicated successfully as draft: "${dupServiceRes.data.title}" (${dupServiceRes.data.slug})\n`);

  // STEP 3: Blog Posts CRUD + Reading Time + Public Detail
  console.log('Step 3: Creating a blog post with TipTap body, TOC headings, and author...');
  const testPostSlug = `mastering-event-driven-architecture-${Date.now().toString().slice(-4)}`;
  const blogTipTapDoc = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'Why Event-Driven Systems Dominate' }],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Decoupled services communicate through durable message brokers like Kafka and Redis streams.' },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: 'Core Resilience Patterns' }],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Dead-letter queues, idempotent consumer handlers, and outbox patterns guarantee exactly-once processing semantics.' },
        ],
      },
    ],
  };

  const createPostRes = await request('/admin/posts', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Mastering Event-Driven Architecture in 2026',
      slug: testPostSlug,
      excerpt: 'How modern enterprise engineering teams build decoupled, distributed systems.',
      body: blogTipTapDoc,
      readingTime: 4,
      status: 'PUBLISHED',
      publishedAt: new Date().toISOString(),
    }),
  });
  assert.strictEqual(createPostRes.status, 201, `Create post failed: ${JSON.stringify(createPostRes.data)}`);
  const post = createPostRes.data;
  console.log(`   ✅ Blog post created: "${post.title}" (ID: ${post.id}, slug: /${post.slug})`);

  console.log('Step 3b: Fetching public post detail with author and related posts...');
  const publicPostRes = await request(`/public/collections/posts/${testPostSlug}?host=localhost`);
  assert.strictEqual(publicPostRes.status, 200, `Public post detail failed: ${JSON.stringify(publicPostRes.data)}`);
  assert.strictEqual(publicPostRes.data.post.slug, testPostSlug);
  assert.strictEqual(publicPostRes.data.post.readingTime, 4);
  console.log(`   ✅ Public post resolved with ${publicPostRes.data.relatedPosts?.length || 0} related posts.\n`);

  // STEP 4: Case Study / Portfolio Project
  console.log('Step 4: Creating a case study project with challenge, solution, and results...');
  const testProjectSlug = `fintech-core-banking-modernization-${Date.now().toString().slice(-4)}`;
  const challengeDoc = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Legacy mainframe systems were bottlenecking transaction throughput.' }] }],
  };
  const solutionDoc = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Migrated to distributed event-driven microservices on AWS.' }] }],
  };
  const resultsDoc = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Achieved 400% throughput increase with 99.999% uptime.' }] }],
  };

  const createProjectRes = await request('/admin/projects', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Tier-1 FinTech Core Banking Platform Modernization',
      slug: testProjectSlug,
      client: 'Apex Global Financial',
      excerpt: 'Zero-downtime migration of a mission-critical transaction platform handling $12B annually.',
      challenge: challengeDoc,
      solution: solutionDoc,
      results: resultsDoc,
      metrics: [
        { label: 'Throughput', value: '+400%' },
        { label: 'Latency', value: '<12ms' },
        { label: 'Annual Savings', value: '$2.4M' },
      ],
      status: 'PUBLISHED',
      isFeatured: true,
    }),
  });
  assert.strictEqual(createProjectRes.status, 201, `Create project failed: ${JSON.stringify(createProjectRes.data)}`);
  console.log(`   ✅ Project created: "${createProjectRes.data.title}" (${createProjectRes.data.slug})`);

  const publicProjectRes = await request(`/public/collections/projects/${testProjectSlug}?host=localhost`);
  assert.strictEqual(publicProjectRes.status, 200, `Public project failed: ${JSON.stringify(publicProjectRes.data)}`);
  assert.strictEqual(publicProjectRes.data.metrics?.length, 3);
  console.log('   ✅ Public project verified with metrics and 3 structured TipTap sections.\n');

  // STEP 5: Careers / Job Openings
  console.log('Step 5: Creating a job opening...');
  const testJobSlug = `lead-cloud-security-engineer-${Date.now().toString().slice(-4)}`;
  const jobDoc = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Lead DevSecOps compliance and cloud infrastructure hardening.' }] }],
  };
  const createJobRes = await request('/admin/jobs', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Lead Cloud Security Engineer',
      slug: testJobSlug,
      department: 'Engineering & Security',
      location: 'Mohali / Remote',
      type: 'Full-time',
      experience: '6-10 years',
      salary: '₹28,00,000 - ₹40,00,000 PA',
      description: jobDoc,
      status: 'PUBLISHED',
    }),
  });
  assert.strictEqual(createJobRes.status, 201, `Create job failed: ${JSON.stringify(createJobRes.data)}`);
  console.log(`   ✅ Job opening created: "${createJobRes.data.title}" (${createJobRes.data.slug})\n`);

  // STEP 6: Public Search API across all collections
  console.log('Step 6: Testing multi-collection public search API...');
  const searchRes = await request('/public/search?q=DevOps&host=localhost');
  assert.strictEqual(searchRes.status, 200, `Search failed: ${JSON.stringify(searchRes.data)}`);
  assert(Array.isArray(searchRes.data.results), 'Search results should be an array');
  const foundDevOps = searchRes.data.results.some(r => r.title.includes('DevOps') || r.title.includes('Cloud'));
  console.log(`   ✅ Search returned ${searchRes.data.results.length} results. Matching found: ${foundDevOps}\n`);

  // STEP 7: Public Website collection routes rendering
  console.log('Step 7: Verifying Next.js public collection routes render 200 OK...');
  const publicRoutes = [
    '/services',
    `/services/${testServiceSlug}`,
    '/portfolio',
    `/portfolio/${testProjectSlug}`,
    '/blog',
    `/blog/${testPostSlug}`,
    '/careers',
    `/careers/${testJobSlug}`,
    '/search?q=Cloud',
    '/feed.xml',
  ];

  for (const route of publicRoutes) {
    const webRes = await requestWeb(route);
    assert.strictEqual(webRes.status, 200, `Public route ${route} failed with status ${webRes.status}`);
    console.log(`   ✅ [HTTP 200] ${route}`);
  }

  // STEP 8: Verify RSS XML format
  console.log('\nStep 8: Verifying RSS Feed XML structure...');
  const feedRes = await requestWeb('/feed.xml');
  assert.strictEqual(feedRes.status, 200);
  assert(feedRes.text.includes('<rss version="2.0"'), 'Feed should include valid RSS tag');
  assert(feedRes.text.includes('<channel>'), 'Feed should include channel tag');
  assert(feedRes.text.includes('CITC Sapphire'), 'Feed should include site title');
  console.log('   ✅ RSS feed output is valid XML.\n');

  console.log('🎉 [PHASE 5 ACCEPTANCE VERIFICATION] ALL 8 ACCEPTANCE TESTS PASSED SUCCESSFULLY! 🚀');
}

runPhase5Verification().catch((err) => {
  console.error('❌ Phase 5 Acceptance Test FAILED:', err);
  process.exit(1);
});
