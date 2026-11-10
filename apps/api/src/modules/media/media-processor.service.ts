// apps/api/src/modules/media/media-processor.service.ts
// Sharp-based image processing pipeline: resize, WebP/AVIF variants, blurDataUrl, dominantColor

import { Injectable, Logger } from '@nestjs/common';
import sharp, { type Sharp } from 'sharp';
import { join } from 'node:path';
import { unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import type { QualityMode, ImageVariant, ProcessImageJobData } from './media.types.js';
import { MediaStorageService } from './media-storage.service.js';

const WIDTHS = [320, 640, 960, 1280, 1920, 2560] as const;

interface QualitySettings {
  jpeg: { quality: number; mozjpeg: boolean; chromaSubsampling: string };
  webp: { quality: number; smartSubsample: boolean; effort: number };
  avif: { quality: number; effort: number; chromaSubsampling: string };
}

const QUALITY_PRESETS: Record<QualityMode, QualitySettings> = {
  'visually-lossless': {
    jpeg: { quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' },
    webp: { quality: 88, smartSubsample: true, effort: 5 },
    avif: { quality: 70, effort: 5, chromaSubsampling: '4:4:4' },
  },
  balanced: {
    jpeg: { quality: 80, mozjpeg: true, chromaSubsampling: '4:2:0' },
    webp: { quality: 78, smartSubsample: true, effort: 4 },
    avif: { quality: 60, effort: 4, chromaSubsampling: '4:2:0' },
  },
  lossless: {
    jpeg: { quality: 100, mozjpeg: false, chromaSubsampling: '4:4:4' },
    webp: { quality: 100, smartSubsample: false, effort: 6 },
    avif: { quality: 100, effort: 6, chromaSubsampling: '4:4:4' },
  },
};

export interface ProcessImageResult {
  variants: ImageVariant[];
  blurDataUrl: string;
  dominantColor: string;
  optimizedPath: string;
  optimizedBytes: number;
  originalWidth: number;
  originalHeight: number;
}

@Injectable()
export class MediaProcessorService {
  private readonly logger = new Logger(MediaProcessorService.name);

  constructor(private readonly storage: MediaStorageService) {}

  async processImage(data: ProcessImageJobData): Promise<ProcessImageResult> {
    const q = QUALITY_PRESETS[data.qualityMode] ?? QUALITY_PRESETS['visually-lossless'];
    const { tmpPath, finalDir, slug, ext } = data;

    this.logger.log(`Processing image: ${slug}${ext} → ${finalDir}`);

    // Auto-orient first (EXIF rotation) and get metadata
    const baseImg: Sharp = sharp(tmpPath).rotate();
    const meta = await baseImg.metadata();
    const originalWidth = meta.width ?? 0;
    const originalHeight = meta.height ?? 0;

    // --- Optimized master (strip EXIF, max 2560px, same format) ---
    const masterExt = this.canonicalExt(meta.format ?? 'jpeg');
    const masterPath = join(finalDir, `${slug}${masterExt}`);
    const masterPipeline = sharp(tmpPath).rotate().withMetadata({ orientation: undefined });

    if (originalWidth > 2560) {
      masterPipeline.resize(2560, undefined, { withoutEnlargement: true });
    }

    await this.applyJpegLikeFormat(masterPipeline, meta.format ?? 'jpeg', q).toFile(masterPath);
    const masterBytes = await this.storage.fileSize(masterPath);

    this.logger.debug(`Master created: ${masterPath} (${masterBytes} bytes)`);

    // --- Generate responsive variants ---
    const variants: ImageVariant[] = [];
    const publicBase = this.storage.toPublicUrl(finalDir);

    for (const width of WIDTHS) {
      if (width > originalWidth) continue; // Never upscale

      // WebP variant
      const webpName = `${slug}-${width}.webp`;
      const webpPath = join(finalDir, webpName);
      const webpBytes = await this.generateVariant(
        tmpPath,
        webpPath,
        width,
        'webp',
        q,
        masterBytes,
      );
      if (webpBytes > 0) {
        variants.push({
          width,
          format: 'webp',
          url: `${publicBase}/${webpName}`,
          bytes: webpBytes,
        });
      }

      // AVIF variant
      const avifName = `${slug}-${width}.avif`;
      const avifPath = join(finalDir, avifName);
      const avifBytes = await this.generateVariant(
        tmpPath,
        avifPath,
        width,
        'avif',
        q,
        masterBytes,
      );
      if (avifBytes > 0) {
        variants.push({
          width,
          format: 'avif',
          url: `${publicBase}/${avifName}`,
          bytes: avifBytes,
        });
      }
    }

    // --- OG image (1200×630 JPEG) ---
    const ogPath = join(finalDir, `${slug}-og.jpg`);
    await sharp(tmpPath)
      .rotate()
      .resize(1200, 630, { fit: 'cover', position: 'centre' })
      .jpeg({ quality: 85, mozjpeg: true })
      .toFile(ogPath);

    // --- Blur placeholder (16px wide WebP, base64) ---
    const blurBuffer = await sharp(tmpPath)
      .rotate()
      .resize(16, undefined, { withoutEnlargement: false })
      .webp({ quality: 20 })
      .toBuffer();
    const blurDataUrl = `data:image/webp;base64,${blurBuffer.toString('base64')}`;

    // --- Dominant colour ---
    const stats = await sharp(tmpPath).rotate().resize(50, 50, { fit: 'cover' }).raw().toBuffer({ resolveWithObject: true });
    const dominantColor = this.calcDominantColor(stats.data, stats.info.channels);

    return {
      variants,
      blurDataUrl,
      dominantColor,
      optimizedPath: masterPath,
      optimizedBytes: masterBytes,
      originalWidth,
      originalHeight,
    };
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private async generateVariant(
    src: string,
    dest: string,
    width: number,
    format: 'webp' | 'avif',
    q: QualitySettings,
    masterBytes: number,
  ): Promise<number> {
    try {
      const pipeline = sharp(src).rotate().resize(width, undefined, { withoutEnlargement: true });

      if (format === 'webp') {
        pipeline.webp({ quality: q.webp.quality, smartSubsample: q.webp.smartSubsample, effort: q.webp.effort });
      } else {
        pipeline.avif({ quality: q.avif.quality, effort: q.avif.effort, chromaSubsampling: q.avif.chromaSubsampling });
      }

      await pipeline.toFile(dest);
      const bytes = await this.storage.fileSize(dest);

      // If variant is larger than master, discard it (spec: §4)
      if (bytes >= masterBytes) {
        await unlink(dest).catch(() => undefined);
        this.logger.debug(`Discarded ${format} ${width}px — larger than master`);
        return 0;
      }

      return bytes;
    } catch (err) {
      this.logger.warn(`Failed generating ${format} ${width}px variant: ${String(err)}`);
      if (existsSync(dest)) await unlink(dest).catch(() => undefined);
      return 0;
    }
  }

  private applyJpegLikeFormat(pipeline: Sharp, format: string, q: QualitySettings): Sharp {
    switch (format) {
      case 'jpeg':
      case 'jpg':
        return pipeline.jpeg({
          quality: q.jpeg.quality,
          mozjpeg: q.jpeg.mozjpeg,
          chromaSubsampling: q.jpeg.chromaSubsampling,
        });
      case 'webp':
        return pipeline.webp({ quality: q.webp.quality, effort: q.webp.effort });
      case 'avif':
        return pipeline.avif({ quality: q.avif.quality, effort: q.avif.effort });
      case 'png':
        return pipeline.png({ compressionLevel: 9 });
      case 'gif':
        return pipeline; // sharp doesn't re-encode gif meaningfully
      default:
        return pipeline.jpeg({ quality: q.jpeg.quality, mozjpeg: q.jpeg.mozjpeg });
    }
  }

  private canonicalExt(format: string): string {
    const map: Record<string, string> = {
      jpeg: '.jpg',
      jpg: '.jpg',
      png: '.png',
      webp: '.webp',
      avif: '.avif',
      gif: '.gif',
    };
    return map[format] ?? '.jpg';
  }

  private calcDominantColor(raw: Buffer, channels: number): string {
    const len = raw.length;
    let r = 0, g = 0, b = 0, count = 0;
    for (let i = 0; i < len; i += channels) {
      r += raw[i] ?? 0;
      g += raw[i + 1] ?? 0;
      b += raw[i + 2] ?? 0;
      count++;
    }
    if (count === 0) return '#000000';
    const toHex = (n: number) => Math.round(n / count).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }
}

