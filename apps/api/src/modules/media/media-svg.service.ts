// apps/api/src/modules/media/media-svg.service.ts
// SVG sanitization (DOMPurify) + optimization (svgo)

import { Injectable, Logger } from '@nestjs/common';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import DOMPurify from 'isomorphic-dompurify';
import { optimize } from 'svgo';

@Injectable()
export class MediaSvgService {
  private readonly logger = new Logger(MediaSvgService.name);

  /**
   * Sanitize and optimize an SVG.
   * Reads from tmpPath, writes sanitized+optimized SVG to finalPath.
   * Returns the final file size in bytes.
   */
  async processSvg(tmpPath: string, finalPath: string): Promise<number> {
    const raw = await readFile(tmpPath, 'utf8');

    // 1. Sanitize with DOMPurify — removes <script>, event handlers, external refs
    const sanitized = DOMPurify.sanitize(raw, {
      USE_PROFILES: { svg: true, svgFilters: true },
      FORBID_TAGS: ['script', 'use'],
      FORBID_ATTR: ['xlink:href', 'href'],
    });

    if (!sanitized || sanitized.trim().length === 0) {
      throw new Error('SVG sanitization produced empty output — file may be malicious');
    }

    // 2. Optimize with svgo
    let optimized: string;
    try {
      const result = optimize(sanitized, {
        plugins: [
          {
            name: 'preset-default',
            params: {
              overrides: {
                // Keep viewBox for responsive scaling
                removeViewBox: false,
                // Keep title for accessibility
                removeTitle: false,
              },
            },
          } as unknown as import('svgo').PluginConfig,
          'removeDimensions' as unknown as import('svgo').PluginConfig,
        ],
      });
      optimized = result.data;
    } catch (err) {
      this.logger.warn(`svgo optimization failed, using sanitized output: ${String(err)}`);
      optimized = sanitized;
    }

    // 3. Write to final path
    await mkdir(dirname(finalPath), { recursive: true });
    await writeFile(finalPath, optimized, 'utf8');

    const { size } = await import('node:fs').then((m) => m.promises.stat(finalPath));
    this.logger.log(`SVG processed → ${finalPath} (${size} bytes)`);
    return size;
  }
}

