// apps/api/src/main.ts
// HTTP server entry point. The worker entry is at src/worker.ts.
// Config is validated at boot — a missing env var will cause process.exit(1).

import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { loadConfig } from '@citc/config';

import { AppModule } from './app.module.js';

async function bootstrap() {
  // Validate all required environment variables at startup.
  const config = loadConfig();

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(cookieParser());

  // Block /uploads/private/* at Express middleware level (belt-and-suspenders)
  app.use('/uploads/private', (_req: unknown, res: { status: (c: number) => { end: () => void } }) => {
    res.status(404).end();
  });

  app.enableCors({
    origin: [
      config.APP_URL_ADMIN,
      config.WEB_INTERNAL_URL,
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
    ],
    credentials: true,
  });

  // Global prefix for all routes
  app.setGlobalPrefix('', { exclude: ['/health', '/internal/tls-ask'] });

  // Swagger (disabled in production unless explicitly enabled)
  if (config.SWAGGER_ENABLED) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('CITC Sapphire API')
      .setDescription('REST API for CITC Sapphire CMS')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  await app.listen(4000, '0.0.0.0');
  console.log(`\n🚀 CITC Sapphire API running on http://localhost:4000`);
  if (config.SWAGGER_ENABLED) {
    console.log(`📚 Swagger docs: http://localhost:4000/docs`);
  }
}

bootstrap().catch((err: unknown) => {
  console.error('Fatal error during bootstrap:', err);
  process.exit(1);
});

