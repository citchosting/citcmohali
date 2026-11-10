// apps/api/src/worker.ts
// BullMQ worker entry point — run with: node dist/worker.js
// Handles media:process-image and media:process-svg jobs

import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { BullModule, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { loadConfig } from '@citc/config';
import { prisma } from '@citc/db';

import { MediaProcessorService } from './modules/media/media-processor.service.js';
import { MediaSvgService } from './modules/media/media-svg.service.js';
import { MediaStorageService } from './modules/media/media-storage.service.js';
import {
  QUEUE_NAME_MEDIA,
  JOB_PROCESS_IMAGE,
  JOB_PROCESS_SVG,
  type ProcessImageJobData,
  type ProcessSvgJobData,
} from './modules/media/media.types.js';

// ---------------------------------------------------------------------------
// Media Processor (BullMQ Worker)
// ---------------------------------------------------------------------------

@Processor(QUEUE_NAME_MEDIA)
class MediaWorkerProcessor extends WorkerHost {
  private readonly logger = new Logger(MediaWorkerProcessor.name);

  constructor(
    private readonly processor: MediaProcessorService,
    private readonly svgService: MediaSvgService,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    this.logger.log(`Processing job [${job.name}] id=${job.id}`);

    try {
      if (job.name === JOB_PROCESS_IMAGE) {
        await this.handleProcessImage(job.data as ProcessImageJobData);
      } else if (job.name === JOB_PROCESS_SVG) {
        await this.handleProcessSvg(job.data as ProcessSvgJobData);
      } else {
        this.logger.warn(`Unknown job name: ${job.name}`);
      }
    } catch (err) {
      this.logger.error(`Job [${job.name}] id=${job.id} failed: ${String(err)}`);

      const data = job.data as { mediaId?: string };
      if (data?.mediaId) {
        await prisma.media
          .update({
            where: { id: data.mediaId },
            data: { status: 'FAILED' },
          })
          .catch((e: unknown) => this.logger.error(`Failed to update media status: ${String(e)}`));
      }
      throw err;
    }
  }

  private async handleProcessImage(data: ProcessImageJobData): Promise<void> {
    const result = await this.processor.processImage(data);

    // Convert absolute variant URLs to public URLs
    const config = loadConfig();
    const baseUrl = config.PUBLIC_UPLOADS_URL.replace(/\/$/, '');

    const variants = result.variants.map((v) => {
      // v.url is already a /uploads/... relative URL from MediaStorageService
      const publicUrl = v.url.startsWith('http') ? v.url : `${baseUrl}${v.url}`;
      return { ...v, url: publicUrl };
    });

    await prisma.media.update({
      where: { id: data.mediaId },
      data: {
        status: 'READY',
        width: result.originalWidth,
        height: result.originalHeight,
        optimizedBytes: result.optimizedBytes,
        blurDataUrl: result.blurDataUrl,
        dominantColor: result.dominantColor,
        variants: variants as unknown as import('@citc/db').Prisma.InputJsonValue,
      },
    });

    this.logger.log(
      `Image processed: mediaId=${data.mediaId}, variants=${variants.length}, color=${result.dominantColor}`,
    );
  }

  private async handleProcessSvg(data: ProcessSvgJobData): Promise<void> {
    const finalBytes = await this.svgService.processSvg(data.tmpPath, data.finalPath);

    await prisma.media.update({
      where: { id: data.mediaId },
      data: {
        status: 'READY',
        sizeBytes: finalBytes,
      },
    });

    this.logger.log(`SVG processed: mediaId=${data.mediaId}`);
  }
}

// ---------------------------------------------------------------------------
// Worker Module
// ---------------------------------------------------------------------------

@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: () => {
        const config = loadConfig();
        return { connection: { url: config.REDIS_URL } };
      },
    }),
    BullModule.registerQueue({ name: QUEUE_NAME_MEDIA }),
  ],
  providers: [MediaWorkerProcessor, MediaProcessorService, MediaSvgService, MediaStorageService],
})
class WorkerModule {}

// ---------------------------------------------------------------------------
// Bootstrap worker
// ---------------------------------------------------------------------------

async function bootstrap() {
  loadConfig(); // validate env at boot — exits on error

  const app = await NestFactory.createApplicationContext(WorkerModule, {
    logger: ['error', 'warn', 'log'],
  });

  await app.init();
  console.log('🔧 CITC Sapphire Media Worker started — listening for jobs on queue:', QUEUE_NAME_MEDIA);
}

bootstrap().catch((err: unknown) => {
  console.error('Fatal error starting worker:', err);
  process.exit(1);
});
