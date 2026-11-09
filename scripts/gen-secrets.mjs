#!/usr/bin/env node
// scripts/gen-secrets.mjs
// Prints secure random values for every secret in .env.example.
// Usage: pnpm gen:secrets
// Copy the output into your .env file.

import { randomBytes } from 'node:crypto';

function base64(bytes) {
  return randomBytes(bytes).toString('base64url');
}

function hex(bytes) {
  return randomBytes(bytes).toString('hex');
}

console.log(`
# Generated secrets — paste into your .env file
# Run again to rotate secrets (requires a new JWT secret → all users are logged out)

JWT_ACCESS_SECRET=${base64(48)}
JWT_REFRESH_SECRET=${base64(48)}
APP_ENCRYPTION_KEY=${base64(32)}
PUBLIC_API_TOKEN=${base64(32)}
REVALIDATE_SECRET=${base64(32)}
PREVIEW_SECRET=${base64(32)}
POSTGRES_PASSWORD=${hex(24)}
REDIS_PASSWORD=${hex(24)}
`);

