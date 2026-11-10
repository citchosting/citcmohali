// apps/api/src/modules/media/media.service.ts
// Main media upload flow aligned to the Prisma schema (Media model)

import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { createReadStream } from 'node:fs';
import { unlink, mkdir, rm } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileTypeFromFile } from 'file-type';
import { prisma, type MediaStatus } from '@citc/db';
import { loadConfig } from '@citc/config';
import { resolve } from 'node:path';

import { MediaStorageService } from './media-storage.service.js';
import {
  ALL_ALLOWED_MIMES,
  FILE_SIZE_LIMITS,
  QUEUE_NAME_MEDIA,
  JOB_PROCESS_IMAGE,
  JOB_PROCESS_SVG,
  type ProcessImageJobData,
  type ProcessSvgJobData,
} from './media.types.js';

export interface UploadDto {
  siteId: string;
  siteKey: string;
  uploadedById: string;
  folder?: string;
  isPrivate?: boolean;
  qualityMode?: 'visually-lossless' | 'balanced' | 'lossless';
  alt?: string;
  caption?: string;
}

export interface MediaListQuery {
  siteId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  mimeType?: string;
  folder?: string;
  status?: MediaStatus;
}

function mimeToKind(mime: string): 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO' | 'SVG' | 'OTHER' {
  if (mime === 'image/svg+xml') return 'SVG';
  if (mime.startsWith('image/')) return 'IMAGE';
  if (mime.startsWith('video/')) return 'VIDEO';
  if (mime.startsWith('audio/')) return 'AUDIO';
  if (mime === 'application/pdf') return 'DOCUMENT';
  return 'OTHER';
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly storage: MediaStorageService,
    @InjectQueue(QUEUE_NAME_MEDIA) private readonly mediaQueue: Queue,
  ) {}

  // ---------------------------------------------------------------------------
  // Upload
  // ---------------------------------------------------------------------------

  async upload(file: Express.Multer.File, dto: UploadDto) {
    const {
      siteId,
      siteKey,
      uploadedById,
      folder,
      isPrivate = false,
      qualityMode = 'visually-lossless',
      alt,
      caption,
    } = dto;
    const tmpPath = file.path;

    try {
      // 1. Detect real MIME type from magic bytes
      const detected = await fileTypeFromFile(tmpPath);
      const mimeType = detected?.mime ?? file.mimetype;

      // 2. Validate MIME type
      if (!ALL_ALLOWED_MIMES.includes(mimeType)) {
        throw new BadRequestException(`File type not allowed: ${mimeType}`);
      }

      // 3. Validate file size
      const maxBytes = FILE_SIZE_LIMITS[mimeType] ?? 10 * 1024 * 1024;
      if (file.size > maxBytes) {
        const mb = Math.round(maxBytes / 1024 / 1024);
        throw new BadRequestException(`File too large. Max size for ${mimeType}: ${mb}MB`);
      }

      // 4. SHA-256 dedupe
      const sha256 = await this.storage.sha256(tmpPath);
      const existing = await prisma.media.findFirst({ where: { siteId, sha256 } });
      if (existing) {
        this.logger.log(`Dedup: sha256=${sha256} → existing mediaId=${existing.id}`);
        await unlink(tmpPath).catch(() => undefined);
        return existing;
      }

      // 5. Slug & short ID
      const slug = this.storage.slugifyFilename(file.originalname);
      const sid = this.storage.shortId();
      const originalExt = extname(file.originalname).toLowerCase() || (detected?.ext ? `.${detected.ext}` : '.bin');
      const fileName = `${slug}${originalExt}`;
      const kind = mimeToKind(mimeType);

      // 6. Determine paths
      let storagePath: string; // relative path under UPLOAD_DIR
      let absoluteDir: string;
      let originalAbsPath: string;
      const uploadDir = resolve(process.cwd(), loadConfig().UPLOAD_DIR);

      if (kind === 'IMAGE') {
        const dir = this.storage.getImageDir(siteKey, slug, sid);
        await this.storage.ensureDir(dir);
        originalAbsPath = join(dir, `original${originalExt}`);
        storagePath = dir.replace(uploadDir, '').replace(/\\/g, '/').replace(/^\//, '');
        absoluteDir = dir;
      } else if (kind === 'SVG') {
        const svgPath = this.storage.getSvgPath(siteKey, slug, sid);
        await mkdir(join(svgPath, '..'), { recursive: true });
        originalAbsPath = svgPath;
        storagePath = svgPath.replace(uploadDir, '').replace(/\\/g, '/').replace(/^\//, '');
        absoluteDir = join(svgPath, '..');
      } else if (kind === 'DOCUMENT' || kind === 'OTHER') {
        if (isPrivate) {
          const p = this.storage.getPrivatePath(siteKey, slug, sid, originalExt);
          await mkdir(join(p, '..'), { recursive: true });
          originalAbsPath = p;
          storagePath = p.replace(uploadDir, '').replace(/\\/g, '/').replace(/^\//, '');
          absoluteDir = join(p, '..');
        } else {
          const p = this.storage.getDocumentPath(siteKey, slug, sid, originalExt);
          await mkdir(join(p, '..'), { recursive: true });
          originalAbsPath = p;
          storagePath = p.replace(uploadDir, '').replace(/\\/g, '/').replace(/^\//, '');
          absoluteDir = join(p, '..');
        }
      } else {
        const p = this.storage.getDocumentPath(siteKey, slug, sid, originalExt);
        await mkdir(join(p, '..'), { recursive: true });
        originalAbsPath = p;
        storagePath = p.replace(uploadDir, '').replace(/\\/g, '/').replace(/^\//, '');
        absoluteDir = join(p, '..');
      }

      // 7. Move tmp → final
      await this.storage.moveFile(tmpPath, originalAbsPath);

      // 8. Create Media DB row (PROCESSING)
      const media = await prisma.media.create({
        data: {
          siteId,
          uploadedById,
          kind,
          folderId: folder ?? null,
          status: 'PROCESSING',
          originalName: file.originalname,
          fileName,
          storagePath,
          mimeType,
          sizeBytes: file.size,
          sha256,
          isPrivate,
          alt: alt ?? null,
          caption: caption ?? null,
        },
      });

      // 9. Enqueue processing job
      if (kind === 'IMAGE') {
        const jobData: ProcessImageJobData = {
          mediaId: media.id,
          siteId,
          siteKey,
          tmpPath: originalAbsPath,
          finalDir: absoluteDir,
          slug,
          ext: originalExt,
          qualityMode,
          maxDimension: 2560,
          mimeType,
        };
        await this.mediaQueue.add(JOB_PROCESS_IMAGE, jobData, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
        });
        this.logger.log(`Enqueued ${JOB_PROCESS_IMAGE} for mediaId=${media.id}`);
      } else if (kind === 'SVG') {
        const jobData: ProcessSvgJobData = {
          mediaId: media.id,
          tmpPath: originalAbsPath,
          finalPath: originalAbsPath,
        };
        await this.mediaQueue.add(JOB_PROCESS_SVG, jobData, { attempts: 2 });
        this.logger.log(`Enqueued ${JOB_PROCESS_SVG} for mediaId=${media.id}`);
      } else {
        // Documents etc. are ready immediately
        await prisma.media.update({ where: { id: media.id }, data: { status: 'READY' } });
      }

      return media;
    } catch (err) {
      await unlink(tmpPath).catch(() => undefined);
      throw err;
    }
  }

  // ---------------------------------------------------------------------------
  // List
  // ---------------------------------------------------------------------------

  async findAll(query: MediaListQuery) {
    const { siteId, page = 1, pageSize = 30, search, mimeType, folder, status } = query;
    const skip = (page - 1) * pageSize;

    const where = {
      siteId,
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { originalName: { contains: search, mode: 'insensitive' as const } },
              { alt: { contains: search, mode: 'insensitive' as const } },
              { caption: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(mimeType ? { mimeType: { startsWith: mimeType } } : {}),
      ...(folder ? { folderId: folder } : {}),
      ...(status ? { status } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.media.findMany({ where, skip, take: pageSize, orderBy: { createdAt: 'desc' } }),
      prisma.media.count({ where }),
    ]);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  // ---------------------------------------------------------------------------
  // Single item
  // ---------------------------------------------------------------------------

  async findOne(id: string, siteId: string) {
    const media = await prisma.media.findFirst({ where: { id, siteId, deletedAt: null } });
    if (!media) throw new NotFoundException('Media not found');
    return media;
  }

  // ---------------------------------------------------------------------------
  // Update metadata
  // ---------------------------------------------------------------------------

  async updateMeta(
    id: string,
    siteId: string,
    data: { alt?: string; caption?: string; focalX?: number; focalY?: number },
  ) {
    await this.findOne(id, siteId);
    return prisma.media.update({
      where: { id },
      data: {
        ...(data.alt !== undefined ? { alt: data.alt } : {}),
        ...(data.caption !== undefined ? { caption: data.caption } : {}),
        ...(data.focalX !== undefined ? { focalX: data.focalX } : {}),
        ...(data.focalY !== undefined ? { focalY: data.focalY } : {}),
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Delete (soft delete, then physical delete)
  // ---------------------------------------------------------------------------

  async delete(id: string, siteId: string) {
    const media = await this.findOne(id, siteId);

    // Check usage
    const usageCount = await prisma.mediaUsage.count({ where: { mediaId: id } });
    if (usageCount > 0) {
      throw new ForbiddenException(`Cannot delete: media is used in ${usageCount} location(s)`);
    }

    // Physical deletion: for images, delete the entire directory
    const uploadDir = resolve(process.cwd(), loadConfig().UPLOAD_DIR);
    const absPath = join(uploadDir, media.storagePath);

    if (media.kind === 'IMAGE') {
      // storagePath is a directory for images
      await rm(absPath, { recursive: true, force: true }).catch(() => undefined);
    } else {
      await this.storage.removeFile(absPath);
    }

    // Hard delete
    await prisma.media.delete({ where: { id } });
    return { deleted: true };
  }

  // ---------------------------------------------------------------------------
  // Private file stream
  // ---------------------------------------------------------------------------

  async getPrivateStream(id: string, siteId: string) {
    const media = await this.findOne(id, siteId);
    if (!media.isPrivate) throw new BadRequestException('File is not private');

    const uploadDir = resolve(process.cwd(), loadConfig().UPLOAD_DIR);
    const absPath = join(uploadDir, media.storagePath);

    return {
      stream: createReadStream(absPath),
      mimeType: media.mimeType,
      filename: media.fileName,
    };
  }

  // ---------------------------------------------------------------------------
  // Folder management (uses MediaFolder model)
  // ---------------------------------------------------------------------------

  async listFolders(siteId: string) {
    return prisma.mediaFolder.findMany({
      where: { siteId },
      orderBy: { name: 'asc' },
    });
  }

  async createFolder(siteId: string, name: string) {
    const sanitized = name.trim().replace(/[^a-zA-Z0-9 _\-/]/g, '').slice(0, 100);
    if (!sanitized) throw new BadRequestException('Invalid folder name');
    return prisma.mediaFolder.create({ data: { siteId, name: sanitized } });
  }

  // ---------------------------------------------------------------------------
  // Storage usage
  // ---------------------------------------------------------------------------

  async storageUsage(siteId: string) {
    const result = await prisma.media.aggregate({
      where: { siteId, deletedAt: null },
      _sum: { sizeBytes: true },
      _count: true,
    });
    return {
      totalBytes: Number(result._sum.sizeBytes ?? 0),
      count: result._count,
    };
  }

  // ---------------------------------------------------------------------------
  // Public URL helper (for frontend rendering)
  // ---------------------------------------------------------------------------

  getPublicUrl(storagePath: string): string {
    const config = loadConfig();
    return `${config.PUBLIC_UPLOADS_URL.replace(/\/$/, '')}/${storagePath.replace(/^\//, '')}`;
  }
}
