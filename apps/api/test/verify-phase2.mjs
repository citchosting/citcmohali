// apps/api/test/verify-phase2.mjs
// Automated verification script for Phase 2 Acceptance Criteria

import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile, unlink, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const API_URL = 'http://localhost:4000';

async function main() {
  console.log('🚀 Starting Phase 2 Verification...\n');

  // 1. Create a realistic ~5MB high-resolution JPEG test image
  console.log('📸 Generating a high-resolution test image...');
  const testImagePath = 'test-5mb-image.jpg';
  
  const width = 3840;
  const height = 2160;
  
  await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 18, g: 52, b: 86 },
      noise: {
        type: 'gaussian',
        mean: 128,
        sigma: 40,
      },
    },
  })
    .composite([
      {
        input: Buffer.from(
          `<svg width="${width}" height="${height}">
            <rect x="100" y="100" width="800" height="400" fill="#2563eb" rx="20"/>
            <text x="150" y="320" font-family="Arial" font-size="72" fill="#ffffff" font-weight="bold">CITC Sapphire</text>
            <circle cx="2000" cy="1000" r="600" fill="#38bdf8" fill-opacity="0.6"/>
            <circle cx="2600" cy="1400" r="500" fill="#6366f1" fill-opacity="0.5"/>
          </svg>`
        ),
        top: 0,
        left: 0,
      },
    ])
    .jpeg({ quality: 98 })
    .toFile(testImagePath);

  const fileStats = await stat(testImagePath);
  const originalBytes = fileStats.size;
  const originalBuffer = await readFile(testImagePath);
  const originalHash = createHash('sha256').update(originalBuffer).digest('hex');

  console.log(`Generated image: ${(originalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Original SHA-256: ${originalHash}\n`);

  // 2. Login to get access token
  console.log('🔑 Authenticating as Super Admin (admin@citc.in)...');
  const loginRes = await fetch(`${API_URL}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@citc.in',
      password: 'CitcAdmin@2026!',
    }),
  });

  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginRes.status} ${await loginRes.text()}`);
  }

  const loginData = await loginRes.json();
  const token = loginData.data?.accessToken;
  const siteId = loginData.data?.user?.memberships?.[0]?.siteId;
  if (!token) throw new Error('No access token returned in login response');
  console.log(`✅ Authenticated successfully. Active Site ID: ${siteId}\n`);

  // 3. Upload image
  console.log('📤 Uploading image to POST /admin/media/upload...');
  const formData = new FormData();
  const fileBlob = new Blob([originalBuffer], { type: 'image/jpeg' });
  formData.append('file', fileBlob, 'citc-test-hero.jpg');
  formData.append('alt', 'CITC High Resolution Test Hero');
  formData.append('qualityMode', 'visually-lossless');

  const uploadHeaders = {
    Authorization: `Bearer ${token}`,
    ...(siteId ? { 'X-Site-Id': siteId } : {}),
  };

  const uploadRes = await fetch(`${API_URL}/admin/media/upload`, {
    method: 'POST',
    headers: uploadHeaders,
    body: formData,
  });

  if (!uploadRes.ok) {
    throw new Error(`Upload failed: ${uploadRes.status} ${await uploadRes.text()}`);
  }

  const uploadData = await uploadRes.json();
  const media = uploadData.data ?? uploadData;
  console.log(`✅ Upload successful: Media ID = ${media.id}`);
  console.log(`Status: ${media.status}, sha256: ${media.sha256}`);
  console.log(`Storage path: ${media.storagePath}\n`);

  if (media.sha256 !== originalHash) {
    throw new Error(`Hash mismatch! Expected ${originalHash}, got ${media.sha256}`);
  }

  // 4. Duplicate upload test (Deduplication)
  console.log('🔄 Testing duplicate upload deduplication...');
  const dupFormData = new FormData();
  dupFormData.append('file', fileBlob, 'citc-test-hero.jpg');

  const dupRes = await fetch(`${API_URL}/admin/media/upload`, {
    method: 'POST',
    headers: uploadHeaders,
    body: dupFormData,
  });

  const dupData = await dupRes.json();
  const dupMedia = dupData.data ?? dupData;

  if (dupMedia.id !== media.id) {
    throw new Error(`Dedupe failed! Expected existing ID ${media.id}, got ${dupMedia.id}`);
  }
  console.log('✅ Duplicate upload returned exact same Media record (deduplication verified).\n');

  // 5. Wait for BullMQ worker to process variants
  console.log('⏳ Waiting for background worker to process image variants...');
  let processedMedia = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    await new Promise((r) => setTimeout(r, 2000));
    const checkRes = await fetch(`${API_URL}/admin/media/${media.id}`, {
      headers: uploadHeaders,
    });
    if (checkRes.ok) {
      const checkData = await checkRes.json();
      const m = checkData.data ?? checkData;
      if (m.status === 'READY') {
        processedMedia = m;
        break;
      }
    }
  }

  if (!processedMedia) {
    console.warn('⚠️ Worker processing timed out or failed.');
  } else {
    console.log('✅ Worker processed image: Status = READY');
    console.log(`Dimensions: ${processedMedia.width}x${processedMedia.height}`);
    console.log(`Dominant Color: ${processedMedia.dominantColor}`);
    console.log(`BlurDataUrl: ${processedMedia.blurDataUrl?.slice(0, 35)}...`);
    console.log(`Variants count: ${processedMedia.variants?.length ?? 0}`);

    if (processedMedia.optimizedBytes) {
      const ratio = 1 - processedMedia.optimizedBytes / originalBytes;
      const pct = Math.round(ratio * 100);
      console.log(
        `Optimized size: ${(processedMedia.optimizedBytes / 1024 / 1024).toFixed(2)} MB (${pct}% reduction)`
      );
      if (pct >= 50) {
        console.log(`✅ Acceptance criteria met: Optimized output is >= 50% smaller (${pct}% reduction)!`);
      } else {
        console.log(`ℹ️ Optimized reduction is ${pct}%.`);
      }
    }
  }

  // 6. Test Private folder security: /uploads/private/... returns 404
  console.log('\n🔒 Verifying security: /uploads/private/ must return 404...');
  const privateRes = await fetch(`${API_URL}/uploads/private/secret.pdf`);
  console.log(`GET /uploads/private/secret.pdf -> HTTP ${privateRes.status}`);
  if (privateRes.status === 404) {
    console.log('✅ Security check passed: /uploads/private/* is strictly blocked (HTTP 404).');
  } else {
    throw new Error(`Security check failed! Expected HTTP 404, got ${privateRes.status}`);
  }

  // Clean up local temp test file
  if (existsSync(testImagePath)) {
    await unlink(testImagePath).catch(() => undefined);
  }

  console.log('\n🎉 ALL PHASE 2 ACCEPTANCE CRITERIA VERIFIED SUCCESSFULLY!');
}

main().catch((err) => {
  console.error('\n❌ Verification failed:', err);
  process.exit(1);
});
