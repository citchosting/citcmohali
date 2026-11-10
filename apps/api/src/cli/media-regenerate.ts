// apps/api/src/cli/media-regenerate.ts
// Rebuilds all image variants for a site: pnpm media:regenerate --site=citc-main

import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { loadConfig } from '@citc/config';
import { prisma, type Prisma } from '@citc/db';
import { MediaStorageService } from '../modules/media/media-storage.service.js';
import { MediaProcessorService } from '../modules/media/media-processor.service.js';
import type { QualityMode, ProcessImageJobData } from '../modules/media/media.types.js';

async function main() {
  const config = loadConfig();
  const args = process.argv.slice(2);

  let siteKey: string | undefined;
  let qualityMode: QualityMode = 'visually-lossless';

  for (const arg of args) {
    if (arg.startsWith('--site=')) {
      siteKey = arg.replace('--site=', '').trim();
    } else if (arg.startsWith('--quality=')) {
      qualityMode = arg.replace('--quality=', '').trim() as QualityMode;
    }
  }

  console.log(`\n🖼️  CITC Sapphire Media Regenerator`);
  console.log(`Mode: ${qualityMode}`);
  if (siteKey) console.log(`Target Site: ${siteKey}`);
  else console.log(`Target Site: ALL sites`);

  let siteId: string | undefined;

  if (siteKey) {
    const site = await prisma.site.findFirst({
      where: {
        OR: [{ key: siteKey }, { id: siteKey }],
      },
    });
    if (!site) {
      console.error(`❌ Site "${siteKey}" not found in database.`);
      process.exit(1);
    }
    siteId = site.id;
  }

  const mediaItems = await prisma.media.findMany({
    where: {
      kind: 'IMAGE',
      deletedAt: null,
      ...(siteId ? { siteId } : {}),
    },
    include: {
      site: true,
    },
  });

  console.log(`Found ${mediaItems.length} image(s) to process.\n`);

  const storage = new MediaStorageService();
  const processor = new MediaProcessorService(storage);
  const uploadDir = resolve(process.cwd(), config.UPLOAD_DIR);
  const baseUrl = config.PUBLIC_UPLOADS_URL.replace(/\/$/, '');

  let succeeded = 0;
  let failed = 0;

  for (let i = 0; i < mediaItems.length; i++) {
    const item = mediaItems[i]!;
    const itemSiteKey = item.site.key;
    const progress = `[${i + 1}/${mediaItems.length}]`;

    // Folder on disk
    const finalDir = join(uploadDir, item.storagePath);
    if (!existsSync(finalDir)) {
      console.warn(`${progress} ⚠️ Folder missing for media ${item.id}: ${finalDir}`);
      failed++;
      continue;
    }

    // Find original.* in that folder
    const files = await readdir(finalDir);
    const originalFile = files.find((f) => f.startsWith('original.'));
    if (!originalFile) {
      console.warn(`${progress} ⚠️ No original file found in ${finalDir}`);
      failed++;
      continue;
    }

    const tmpPath = join(finalDir, originalFile);
    const originalExt = extname(originalFile);
    const slug = storage.slugifyFilename(item.fileName);

    const jobData: ProcessImageJobData = {
      mediaId: item.id,
      siteId: item.siteId,
      siteKey: itemSiteKey,
      tmpPath,
      finalDir,
      slug,
      ext: originalExt,
      qualityMode,
      maxDimension: 2560,
      mimeType: item.mimeType,
    };

    try {
      const result = await processor.processImage(jobData);

      const variants = result.variants.map((v) => {
        const publicUrl = v.url.startsWith('http') ? v.url : `${baseUrl}${v.url}`;
        return { ...v, url: publicUrl };
      });

      await prisma.media.update({
        where: { id: item.id },
        data: {
          status: 'READY',
          width: result.originalWidth,
          height: result.originalHeight,
          optimizedBytes: result.optimizedBytes,
          blurDataUrl: result.blurDataUrl,
          dominantColor: result.dominantColor,
          variants: variants as unknown as Prisma.InputJsonValue,
        },
      });

      const savings =
        item.sizeBytes > 0
          ? Math.round((1 - result.optimizedBytes / item.sizeBytes) * 100)
          : 0;

      console.log(
        `${progress} ✅ ${item.fileName} (${result.variants.length} variants, ${savings}% space saved, dominant: ${result.dominantColor})`,
      );
      succeeded++;
    } catch (err) {
      console.error(`${progress} ❌ Failed to regenerate ${item.fileName}:`, err);
      failed++;
    }
  }

  console.log(`\n🎉 Done! Succeeded: ${succeeded}, Failed: ${failed}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Fatal error in media:regenerate:', err);
  process.exit(1);
});
