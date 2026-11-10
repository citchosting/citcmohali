/** @type {import('next').NextConfig} */
const isStandalone =
  process.env.NEXT_OUTPUT_STANDALONE === 'true' ||
  (process.env.NODE_ENV === 'production' && process.platform !== 'win32');

const nextConfig = {
  output: isStandalone ? 'standalone' : undefined,

  images: {
    unoptimized: true,
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
        ],
      },
    ];
  },
};

export default nextConfig;
