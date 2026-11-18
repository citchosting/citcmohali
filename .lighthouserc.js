// .lighthouserc.js
module.exports = {
  ci: {
    collect: {
      url: [
        'http://localhost:3000/',
        'http://localhost:3000/services/custom-web-software-development',
        'http://localhost:3000/blog/architecting-multi-tenant-microservices-2026',
        'http://localhost:3000/contact',
      ],
      numberOfRuns: 1,
      startServerCommand: 'pnpm --filter @citc/web start',
      startServerReadyPattern: 'Ready in',
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};

