import { z } from 'zod';
import { config as loadDotenv } from 'dotenv';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

// Automatically load .env from current directory or repo root
const candidatePaths = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '../../.env'),
  resolve(process.cwd(), '../.env'),
];
for (const p of candidatePaths) {
  if (existsSync(p)) {
    loadDotenv({ path: p });
    break;
  }
}

// ---------------------------------------------------------------------------
// Environment schema — every required variable must be listed here.
// If a required variable is missing, the app will FAIL FAST with a clear
// message listing every missing / invalid variable. Never use process.env
// directly in application code — always import from this module.
// ---------------------------------------------------------------------------

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // App URLs
  APP_URL_ADMIN: z.string().url(),
  SITE_URL: z.string().url().default('http://localhost:3000'),
  SITE_DOMAIN: z.string().default('localhost'),
  ADMIN_URL: z.string().url().optional(),
  API_INTERNAL_URL: z.string().url().default('http://localhost:4000'),
  WEB_INTERNAL_URL: z.string().url().default('http://localhost:3000'),

  // Database
  DATABASE_URL: z.string().min(1),

  // Redis
  REDIS_URL: z.string().min(1),
  REDIS_PASSWORD: z.string().optional(),

  // Auth secrets
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  APP_ENCRYPTION_KEY: z.string().min(43), // 32 bytes base64 ≥ 43 chars

  // API tokens
  PUBLIC_API_TOKEN: z.string().min(16),
  REVALIDATE_SECRET: z.string().min(16),
  PREVIEW_SECRET: z.string().min(16),

  // Media
  UPLOAD_DIR: z.string().min(1),
  PUBLIC_UPLOADS_URL: z.string().url(),
  SERVE_UPLOADS: z
    .string()
    .transform((v) => v === 'true')
    .default('true'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(25),

  // SMTP
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().positive().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_SECURE: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  MAIL_FROM: z.string().min(1),

  // Seed (optional at runtime, required for the seed script)
  SEED_ADMIN_EMAIL: z.string().email().optional(),
  SEED_ADMIN_PASSWORD: z.string().min(8).optional(),

  // Dev
  DEV_SITE_HOST: z.string().optional(),

  // Production
  ACME_EMAIL: z.string().email().optional(),
  ADMIN_HOST: z.string().min(1).optional(),
  POSTGRES_PASSWORD: z.string().optional(),

  // Feature flags
  SWAGGER_ENABLED: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  BACKUP_BEFORE_MIGRATE: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  SHOW_SAMPLE_CONTENT: z
    .string()
    .transform((v) => v === 'true')
    .default('true'),
});

export type AppConfig = z.infer<typeof envSchema>;

let _config: AppConfig | undefined;

/**
 * Load, validate and return the application configuration.
 * Throws with a clear message on the first bad boot.
 * Subsequent calls return the cached result.
 */
export function loadConfig(): AppConfig {
  if (_config) return _config;

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  • ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    console.error(`\n❌  Configuration error — missing or invalid environment variables:\n${issues}\n`);
    process.exit(1);
  }

  _config = result.data;
  return result.data;
}

/** Convenience re-export for callers that just need the config object. */
export function getConfig(): AppConfig {
  return loadConfig();
}

