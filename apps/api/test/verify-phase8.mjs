// apps/api/test/verify-phase8.mjs
import assert from 'node:assert';

const API_BASE = 'http://localhost:4000';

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

async function runPhase8Verification() {
  console.log('🚀 [PHASE 8 ACCEPTANCE VERIFICATION] Starting automated test suite...\n');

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

  // STEP 2: Caddy On-Demand TLS Ask Endpoint
  console.log('Step 2: Testing Caddy On-Demand TLS endpoint (/internal/tls-ask)...');
  const tlsKnownRes = await request('/internal/tls-ask?domain=localhost');
  assert.strictEqual(tlsKnownRes.status, 200, 'Expected 200 OK for known domain "localhost"');

  const tlsUnknownRes = await request('/internal/tls-ask?domain=completely-unknown-fake-domain.xyz');
  assert.strictEqual(tlsUnknownRes.status, 404, 'Expected 404 Not Found for unmapped domain');
  console.log('   ✅ Known domain returns 200 OK');
  console.log('   ✅ Unknown domain returns 404 Not Found\n');

  // STEP 3: Multi-site Listing & Theme Selection
  console.log('Step 3: Listing sites and theme presets...');
  const sitesRes = await request('/admin/sites', { headers: adminAuthHeaders });
  assert.strictEqual(sitesRes.status, 200, 'Failed to fetch sites');
  assert(Array.isArray(sitesRes.data), 'Expected array of sites');
  const mainSite = sitesRes.data.find((s) => s.key === 'citc-main') || sitesRes.data[0];
  assert(mainSite, 'Main site not found');

  const themesRes = await request('/admin/themes', { headers: adminAuthHeaders });
  assert.strictEqual(themesRes.status, 200, 'Failed to fetch themes');
  assert(Array.isArray(themesRes.data), 'Expected array of themes');
  const alternativeTheme =
    themesRes.data.find((t) => t.slug === 'midnight-aurora' || t.slug === 'emerald-executive') ||
    themesRes.data[1] ||
    themesRes.data[0];
  console.log(`   ✅ Located source site "${mainSite.name}" (${mainSite.key})`);
  console.log(`   ✅ Selected alternative theme "${alternativeTheme.name}" (${alternativeTheme.slug})\n`);

  // STEP 4: Site Cloner (Phase 8 Acceptance Requirement)
  console.log('Step 4: Cloning "CITC Main" into "CITC Enterprise Demo 3" with domain "site3.localhost"...');
  const cloneTimestamp = Date.now();
  const cloneDomain = `site3-${cloneTimestamp}.localhost`;
  const cloneKey = `citc-demo-3-${cloneTimestamp}`;

  const cloneRes = await request(`/admin/sites/${mainSite.id}/clone`, {
    method: 'POST',
    headers: adminAuthHeaders,
    body: JSON.stringify({
      name: 'CITC Enterprise Demo 3',
      key: cloneKey,
      domain: cloneDomain,
      themeId: alternativeTheme.id,
      copyContent: true,
    }),
  });

  assert.strictEqual(cloneRes.status, 201, `Clone failed: ${JSON.stringify(cloneRes.data)}`);
  const clonedSite = cloneRes.data;
  assert.strictEqual(clonedSite.key, cloneKey);
  assert.strictEqual(clonedSite.name, 'CITC Enterprise Demo 3');
  assert(
    clonedSite.domains.some((d) => d.host === cloneDomain && d.isPrimary),
    'Expected new primary domain mapped to cloned site',
  );
  console.log(`   ✅ Cloned site created with ID: ${clonedSite.id}`);
  console.log(`   ✅ Primary domain mapped: ${cloneDomain}\n`);

  // STEP 5: Verify TLS Ask for Newly Cloned Domain
  console.log('Step 5: Verifying Caddy TLS Ask for new cloned domain...');
  const tlsNewDomainRes = await request(`/internal/tls-ask?domain=${cloneDomain}`);
  assert.strictEqual(tlsNewDomainRes.status, 200, `Expected 200 OK for new domain "${cloneDomain}"`);
  console.log(`   ✅ /internal/tls-ask?domain=${cloneDomain} returned 200 OK\n`);

  // STEP 6: Verify Multi-Tenant Public Resolution with Theme
  console.log('Step 6: Testing public site context resolution for new domain...');
  const publicContextRes = await request(`/public/site-context?host=${cloneDomain}`);
  assert.strictEqual(publicContextRes.status, 200, 'Public site context resolution failed');
  assert.strictEqual(publicContextRes.data.site.key, cloneKey);
  assert.strictEqual(publicContextRes.data.theme.id, alternativeTheme.id);
  console.log(`   ✅ Site resolved host "${cloneDomain}" -> Site "${publicContextRes.data.site.name}"`);
  console.log(`   ✅ Theme correctly applied: "${publicContextRes.data.theme.name}" (${publicContextRes.data.theme.slug})\n`);

  // STEP 7: Users & Roles Management
  console.log('Step 7: Testing User & Role management...');
  const testEmail = `editor-${Date.now()}@citc.in`;
  const createUserRes = await request('/admin/users', {
    method: 'POST',
    headers: adminAuthHeaders,
    body: JSON.stringify({
      name: 'Jane Staff Editor',
      email: testEmail,
      password: 'EditorPassword2026!',
      isSuperAdmin: false,
    }),
  });
  assert.strictEqual(createUserRes.status, 201, `Create user failed: ${JSON.stringify(createUserRes.data)}`);
  const newUser = createUserRes.data;
  assert.strictEqual(newUser.email, testEmail);

  // Toggle active status
  const toggleRes = await request(`/admin/users/${newUser.id}/active`, {
    method: 'PATCH',
    headers: adminAuthHeaders,
    body: JSON.stringify({ isActive: false }),
  });
  assert.strictEqual(toggleRes.status, 200, 'Failed to toggle user status');
  assert.strictEqual(toggleRes.data.isActive, false);

  // Test System Role Protection
  const rolesRes = await request('/admin/roles', { headers: adminAuthHeaders });
  const superAdminRole = rolesRes.data.find((r) => r.name === 'Super Admin');
  assert(superAdminRole, 'Super Admin role should exist');

  const deleteSystemRoleRes = await request(`/admin/roles/${superAdminRole.id}`, {
    method: 'DELETE',
    headers: adminAuthHeaders,
  });
  assert.strictEqual(
    deleteSystemRoleRes.status,
    400,
    'Deleting a built-in system role must return 400 Bad Request',
  );
  console.log('   ✅ Staff user created and status toggled');
  console.log('   ✅ System role protection verified: Deleting built-in system role blocked with 400 Bad Request\n');

  // STEP 8: Audit Logging
  console.log('Step 8: Checking Audit Log entries...');
  const auditRes = await request('/admin/audit?pageSize=10', { headers: adminAuthHeaders });
  assert.strictEqual(auditRes.status, 200, 'Failed to fetch audit logs');
  assert(auditRes.data.items.length > 0, 'Audit log items should not be empty');
  console.log(`   ✅ Audit log recorded ${auditRes.data.total} total events (latest: "${auditRes.data.items[0]?.action} ${auditRes.data.items[0]?.resource}")\n`);

  // STEP 9: Trash Manager (Soft-delete & Restore & Purge)
  console.log('Step 9: Testing Soft-delete, Trash inspection, Restore, and Purge...');
  // Create a page to soft delete
  const createPageRes = await request('/admin/pages', {
    method: 'POST',
    headers: adminAuthHeaders,
    body: JSON.stringify({
      title: 'Temporary Trash Test Page',
      slug: `trash-test-${Date.now()}`,
      status: 'DRAFT',
      sections: [],
    }),
  });
  assert.strictEqual(createPageRes.status, 201, 'Failed to create test page');
  const testPageId = createPageRes.data.id;

  // Soft delete page
  const deletePageRes = await request(`/admin/pages/${testPageId}`, {
    method: 'DELETE',
    headers: adminAuthHeaders,
  });
  assert.strictEqual(deletePageRes.status, 200, 'Failed to soft delete page');

  // Check trash
  const trashRes = await request('/admin/trash', { headers: adminAuthHeaders });
  assert.strictEqual(trashRes.status, 200, 'Failed to query trash');
  const trashedItem = trashRes.data.find((t) => t.id === testPageId);
  assert(trashedItem, 'Soft-deleted page must appear in trash');
  console.log(`   ✅ Page "${trashedItem.title}" appeared in trash`);

  // Restore page
  const restoreRes = await request(`/admin/trash/page/${testPageId}/restore`, {
    method: 'POST',
    headers: adminAuthHeaders,
  });
  assert(
    restoreRes.status === 200 || restoreRes.status === 201,
    `Failed to restore page: ${restoreRes.status}`,
  );
  console.log('   ✅ Page successfully restored from trash');

  // Soft delete again and permanently purge
  await request(`/admin/pages/${testPageId}`, { method: 'DELETE', headers: adminAuthHeaders });
  const purgeRes = await request(`/admin/trash/page/${testPageId}/purge`, {
    method: 'DELETE',
    headers: adminAuthHeaders,
  });
  assert.strictEqual(purgeRes.status, 200, 'Failed to purge page from trash');
  console.log('   ✅ Page permanently purged from trash\n');

  // STEP 10: System Health Diagnostics
  console.log('Step 10: Testing System Health Diagnostics API...');
  const healthRes = await request('/admin/system/health', { headers: adminAuthHeaders });
  assert.strictEqual(healthRes.status, 200, 'Health endpoint failed');
  assert.strictEqual(healthRes.data.database.connected, true, 'Database should be connected');
  assert.strictEqual(healthRes.data.redis.connected, true, 'Redis should be connected');
  assert(typeof healthRes.data.storage.totalMb === 'number', 'Storage totalMb should be number');
  assert(typeof healthRes.data.node.memoryMb.rss === 'number', 'Node memory RSS should be number');
  console.log(`   ✅ System Status: ${healthRes.data.status.toUpperCase()}`);
  console.log(`   ✅ Database Latency: ${healthRes.data.database.latencyMs}ms | Redis Latency: ${healthRes.data.redis.latencyMs}ms`);
  console.log(`   ✅ Local Storage: ${healthRes.data.storage.totalFiles} files (${healthRes.data.storage.totalMb} MB)\n`);

  console.log('========================================================================');
  console.log('🎉 [PHASE 8 COMPLETE] All multi-site management, site cloning, Caddy TLS,');
  console.log('   users, roles matrix, audit log, trash, and health acceptance tests PASSED!');
  console.log('========================================================================\n');
}

runPhase8Verification().catch((err) => {
  console.error('\n❌ Phase 8 Verification failed:', err);
  process.exit(1);
});
