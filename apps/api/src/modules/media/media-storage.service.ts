// apps/api/src/modules/media/media-storage.service.ts
// Handles slug generation, folder structure, and SHA-256 dedupe

import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { loadConfig } from '@citc/config';
import { resolve } from 'node:path';

@Injectable()
export class MediaStorageService {
  /**
   * Returns absolute UPLOAD_DIR resolving relative paths from repo root.
   */
  getUploadDir(): string {
    const config = loadConfig();
    return resolve(process.cwd(), config.UPLOAD_DIR);
  }

  getTmpDir(): string {
    return join(this.getUploadDir(), 'tmp');
  }

  /**
   * Generates a 6-char base36 short ID.
   */
  shortId(): string {
    return randomBytes(4).toString('hex').slice(0, 6);
  }

  /**
   * Slugifies a filename: lowercase, strip extension, replace non-alphanum with dash, truncate to 60.
   */
  slugifyFilename(filename: string): string {
    // Remove extension
    const withoutExt = filename.replace(/\.[^.]+$/, '');
    return withoutExt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'file';
  }

  /**
   * Computes SHA-256 of the file at the given path.
   */
  async sha256(filePath: string): Promise<string> {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    for await (const chunk of stream) {
      hash.update(chunk as Buffer);
    }
    return hash.digest('hex');
  }

  /**
   * Returns the absolute directory for image storage:
   * uploads/sites/{siteKey}/images/{yyyy}/{mm}/{slug}-{shortId}/
   */
  getImageDir(siteKey: string, slug: string, sid: string, now = new Date()): string {
    const yyyy = now.getFullYear().toString();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    return join(this.getUploadDir(), 'sites', siteKey, 'images', yyyy, mm, `${slug}-${sid}`);
  }

  /**
   * Returns the absolute path for SVG storage:
   * uploads/sites/{siteKey}/svg/{yyyy}/{mm}/{slug}-{shortId}.svg
   */
  getSvgPath(siteKey: string, slug: string, sid: string, now = new Date()): string {
    const yyyy = now.getFullYear().toString();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dir = join(this.getUploadDir(), 'sites', siteKey, 'svg', yyyy, mm);
    return join(dir, `${slug}-${sid}.svg`);
  }

  /**
   * Returns the absolute path for document storage:
   * uploads/sites/{siteKey}/documents/{yyyy}/{mm}/{slug}-{shortId}.{ext}
   */
  getDocumentPath(siteKey: string, slug: string, sid: string, ext: string, now = new Date()): string {
    const yyyy = now.getFullYear().toString();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dir = join(this.getUploadDir(), 'sites', siteKey, 'documents', yyyy, mm);
    return join(dir, `${slug}-${sid}${ext}`);
  }

  /**
   * Returns the absolute path for private resume storage:
   * uploads/private/{siteKey}/resumes/{yyyy}/{mm}/{shortId}-{slug}.pdf
   */
  getPrivatePath(siteKey: string, slug: string, sid: string, ext: string, now = new Date()): string {
    const yyyy = now.getFullYear().toString();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dir = join(this.getUploadDir(), 'private', siteKey, 'resumes', yyyy, mm);
    return join(dir, `${sid}-${slug}${ext}`);
  }

  /**
   * Moves a file from src to dest, creating parent directories.
   */
  async moveFile(src: string, dest: string): Promise<void> {
    await mkdir(join(dest, '..'), { recursive: true });
    await rename(src, dest).catch(async () => {
      // Cross-device move: copy + delete
      const ws = createWriteStream(dest);
      const rs = createReadStream(src);
      await pipeline(rs, ws);
      await unlink(src);
    });
  }

  /**
   * Creates a directory and all parents.
   */
  async ensureDir(dir: string): Promise<void> {
    await mkdir(dir, { recursive: true });
  }

  /**
   * Removes a file, ignoring if it doesn't exist.
   */
  async removeFile(path: string): Promise<void> {
    await unlink(path).catch(() => undefined);
  }

  /**
   * Converts absolute disk path to a public URL path relative to the uploads dir.
   * e.g. /data/uploads/sites/citc-main/images/2026/01/hero-abc123/original.jpg
   * → /uploads/sites/citc-main/images/2026/01/hero-abc123/original.jpg
   */
  toPublicUrl(absolutePath: string): string {
    const uploadDir = this.getUploadDir();
    const relative = absolutePath.replace(uploadDir, '').replace(/\\/g, '/');
    return '/uploads' + relative;
  }

  /**
   * Returns file size in bytes.
   */
  async fileSize(filePath: string): Promise<number> {
    const s = await stat(filePath);
    return s.size;
  }
}

