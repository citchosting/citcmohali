// apps/api/src/cli/media-verify.ts
// Verifies integrity between database Media rows and disk storage: pnpm media:verify

import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadConfig } from '@citc/config';
import { prisma } from '@citc/db';

async function main() {
  const config = loadConfig();
  console.log(`\n🔍 CITC Sapphire Media Integrity Verifier`);
  console.log(`Upload directory: ${config.UPLOAD_DIR}\n`);

  const uploadDir = resolve(process.cwd(), config.UPLOAD_DIR);

  if (!existsSync(uploadDir)) {
    console.warn(`⚠️ Upload directory does not exist yet: ${uploadDir}`);
    console.log(`Status: Clean (no media uploaded yet)\n`);
    await prisma.$disconnect();
    process.exit(0);
  }

  // 1. Fetch all media from DB
  const dbMedia = await prisma.media.findMany({
    where: { deletedAt: null },
    include: { site: true },
  });

  console.log(`Found ${dbMedia.length} active media record(s) in database.`);

  const missingFiles: Array<{ id: string; fileName: string; path: string; siteKey: string }> = [];
  const validDbPaths = new Set<string>();

  for (const m of dbMedia) {
    const fullPath = join(uploadDir, m.storagePath);
    validDbPaths.add(fullPath.toLowerCase().replace(/\\/g, '/'));

    if (!existsSync(fullPath)) {
      missingFiles.push({
        id: m.id,
        fileName: m.fileName,
        path: m.storagePath,
        siteKey: m.site.key,
      });
    } else {
      // If it's an image folder, verify original.* is present
      if (m.kind === 'IMAGE') {
        const files = await readdir(fullPath);
        const hasOriginal = files.some((f) => f.startsWith('original.'));
        if (!hasOriginal) {
          missingFiles.push({
            id: m.id,
            fileName: m.fileName,
            path: `${m.storagePath} (missing original.*)`,
            siteKey: m.site.key,
          });
        }
      }
    }
  }

  // 2. Scan disk for orphaned files
  const orphanedFiles: string[] = [];

  async function scanDir(currentDir: string) {
    if (!existsSync(currentDir)) return;
    const entries = await readdir(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(currentDir, entry.name);
      const normalized = fullPath.toLowerCase().replace(/\\/g, '/');

      if (entry.isDirectory()) {
        // Check if this directory is a known image folder
        if (validDbPaths.has(normalized)) {
          // It's a tracked image folder, skip scanning inside it
          continue;
        }
        await scanDir(fullPath);
      } else {
        // Files outside tracked folders
        // Check if normalized or parent directory is in validDbPaths
        const parentNormalized = join(fullPath, '..').toLowerCase().replace(/\\/g, '/');
        if (!validDbPaths.has(normalized) && !validDbPaths.has(parentNormalized)) {
          // Check if it's in tmp/
          if (!normalized.includes('/uploads/tmp/')) {
            orphanedFiles.push(fullPath.replace(uploadDir, ''));
          }
        }
      }
    }
  }

  const sitesDir = join(uploadDir, 'sites');
  if (existsSync(sitesDir)) {
    await scanDir(sitesDir);
  }

  // 3. Print report
  console.log(`\n--- Verification Report ---`);
  console.log(`Total DB Media Records: ${dbMedia.length}`);
  console.log(`Missing Files (in DB but not on disk): ${missingFiles.length}`);
  console.log(`Orphaned Files (on disk but not in DB): ${orphanedFiles.length}`);

  if (missingFiles.length > 0) {
    console.log(`\n❌ Missing Files:`);
    for (const item of missingFiles) {
      console.log(`  • [${item.siteKey}] ${item.fileName} (${item.path}) - ID: ${item.id}`);
    }
  }

  if (orphanedFiles.length > 0) {
    console.log(`\n⚠️ Orphaned Files:`);
    for (const p of orphanedFiles) {
      console.log(`  • ${p}`);
    }
  }

  const isClean = missingFiles.length === 0 && orphanedFiles.length === 0;
  if (isClean) {
    console.log(`\n✅ Database and file storage are perfectly in sync!\n`);
  } else {
    console.log(`\n⚠️ Inconsistencies detected.\n`);
  }

  await prisma.$disconnect();
  process.exit(missingFiles.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal error in media:verify:', err);
  process.exit(1);
});
