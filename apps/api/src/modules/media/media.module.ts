// apps/api/src/modules/media/media.module.ts
// NestJS module: wires multer disk storage, BullMQ queue, and all media services

import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { mkdirSync } from 'node:fs';
import { loadConfig } from '@citc/config';
import { resolve } from 'node:path';

import { MediaController } from './media.controller.js';
import { MediaService } from './media.service.js';
import { MediaStorageService } from './media-storage.service.js';
import { MediaProcessorService } from './media-processor.service.js';
import { MediaSvgService } from './media-svg.service.js';
import { QUEUE_NAME_MEDIA } from './media.types.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    AuthModule,
    BullModule.registerQueue({ name: QUEUE_NAME_MEDIA }),
    MulterModule.registerAsync({
      useFactory: () => {
        const config = loadConfig();
        const tmpDir = resolve(process.cwd(), config.UPLOAD_DIR, 'tmp');
        // Ensure tmp dir exists at startup
        mkdirSync(tmpDir, { recursive: true });

        return {
          storage: diskStorage({
            destination: (_req, _file, cb) => cb(null, tmpDir),
            filename: (_req, file, cb) => {
              const unique = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
              const ext = file.originalname.includes('.') ? file.originalname.split('.').pop() ?? 'bin' : 'bin';
              cb(null, `${unique}.${ext}`);
            },
          }),
          limits: {
            fileSize: 200 * 1024 * 1024, // hard upper limit — per-mime limits enforced in service
          },
        };
      },
    }),
  ],
  controllers: [MediaController],
  providers: [MediaService, MediaStorageService, MediaProcessorService, MediaSvgService],
  exports: [MediaService, MediaStorageService],
})
export class MediaModule {}

