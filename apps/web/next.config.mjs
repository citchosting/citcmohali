/** @type {import('next').NextConfig} */
const isStandalone =
  process.env.NEXT_OUTPUT_STANDALONE === 'true' ||
  (process.env.NODE_ENV === 'production' && process.platform !== 'win32');

const adminOrigin = process.env.APP_URL_ADMIN || process.env.ADMIN_URL || 'http://localhost:3001';

const nextConfig = {
  output: isStandalone ? 'standalone' : undefined,

  // We pre-generate our own image variants, so we don't use Next's image optimizer
  images: {
    unoptimized: true,
  },

  // Headers for security
  async headers() {
    return [
      {
        source: '/builder-preview',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Content-Security-Policy', value: `frame-ancestors 'self' ${adminOrigin}` },
        ],
      },
      {
        source: '/((?!builder-preview).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
        ],
      },
    ];
  },
};

export default nextConfig;
