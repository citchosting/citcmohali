// scripts/media-migrate-urls.ts
// Migration script: converts existing media URL fields to media IDs.
// Usage: tsx scripts/media-migrate-urls.ts [--apply]

import { PrismaClient } from '@prisma/client';
import { loadConfig } from '@citc/config';

const config = loadConfig();
const prisma = new PrismaClient({
  datasourceUrl: config.DATABASE_URL,
});

async function main() {
  const isApply = process.argv.includes('--apply');
  console.log(`\n======================================================`);
  console.log(` CITC Sapphire — Media URL to Media ID Migration`);
  console.log(` Mode: ${isApply ? '🚀 APPLY (Writing to DB)' : '🔍 DRY-RUN (Preview only)'}`);
  console.log(`======================================================\n`);

  // 1. Load all Media assets to build filename -> id lookup map
  const mediaList = await prisma.media.findMany({
    select: { id: true, fileName: true, originalName: true },
  });
  const mediaByFilename = new Map<string, string>();
  for (const m of mediaList) {
    if (m.fileName) mediaByFilename.set(m.fileName.toLowerCase(), m.id);
    if (m.originalName) {
      mediaByFilename.set(m.originalName.toLowerCase(), m.id);
    }
  }

  console.log(`Found ${mediaList.length} media records in database.\n`);

  let convertedCount = 0;
  let skippedCount = 0;

  // 2. Scan and migrate SiteSettings
  const settingsList = await prisma.siteSetting.findMany();
  for (const s of settingsList) {
    const general = (s.general as Record<string, any>) || {};
    let modified = false;

    for (const field of ['logoLightUrl', 'logoDarkUrl', 'faviconUrl']) {
      const val = general[field];
      if (typeof val === 'string' && (val.includes('/uploads/') || val.startsWith('/'))) {
        const basename = val.split('/').pop()?.toLowerCase() || '';
        const matchedId = mediaByFilename.get(basename);
        if (matchedId) {
          console.log(`[SiteSetting] ${field}: "${val}" -> Media ID: ${matchedId}`);
          general[field] = matchedId;
          modified = true;
          convertedCount++;
        } else {
          console.log(`[SiteSetting] ${field}: "${val}" -> No matching media row found (kept as is)`);
          skippedCount++;
        }
      }
    }

    if (modified && isApply) {
      await prisma.siteSetting.update({
        where: { siteId: s.siteId },
        data: { general },
      });
      console.log(`✅ Updated SiteSetting for site ${s.siteId}`);
    }
  }

  // 3. Scan and migrate Users (avatar)
  const users = await prisma.user.findMany();
  for (const u of users) {
    if (u.avatarId && (u.avatarId.includes('/uploads/') || u.avatarId.startsWith('http'))) {
      const basename = u.avatarId.split('/').pop()?.toLowerCase() || '';
      const matchedId = mediaByFilename.get(basename);
      if (matchedId) {
        console.log(`[User ${u.email}] avatar: "${u.avatarId}" -> Media ID: ${matchedId}`);
        if (isApply) {
          await prisma.user.update({
            where: { id: u.id },
            data: { avatarId: matchedId },
          });
        }
        convertedCount++;
      } else {
        console.log(`[User ${u.email}] avatar: "${u.avatarId}" -> No matching media row found`);
        skippedCount++;
      }
    }
  }

  console.log(`\n======================================================`);
  console.log(` Summary:`);
  console.log(` Converted: ${convertedCount}`);
  console.log(` Skipped / External: ${skippedCount}`);
  if (!isApply) {
    console.log(`\n💡 Run with '--apply' to persist changes to the database.`);
  }
  console.log(`======================================================\n`);
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
