// apps/web/test/e2e/responsive-qa.spec.ts
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SEEDED_ROUTES = [
  '/',
  '/about',
  '/services',
  '/services/custom-web-software-development',
  '/industries',
  '/industries/healthcare-healthtech',
  '/portfolio',
  '/portfolio/neobank-core-platform',
  '/blog',
  '/blog/architecting-multi-tenant-microservices-2026',
  '/careers',
  '/careers/senior-full-stack-engineer-nextjs-nodejs',
  '/contact',
  '/quote',
  '/faqs',
  '/pricing',
  '/privacy',
  '/terms',
  '/cookies',
  '/refund-policy',
  '/thank-you',
];

test.describe('Responsive QA & Layout Consistency', () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      {
        name: 'citc_cookie_consent',
        value: 'all',
        domain: 'localhost',
        path: '/',
      },
    ]);
  });
  for (const route of SEEDED_ROUTES) {
    test(`Route "${route}" renders without horizontal overflow`, async ({ page }, testInfo) => {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);

      // Wait for layout rendering
      await page.waitForTimeout(200);

      // Assert zero horizontal scrollbar/overflow
      const overflowDetails = await page.evaluate(() => {
        const scrollWidth = document.documentElement.scrollWidth;
        const innerWidth = window.innerWidth;
        const culprits: Array<{ tag: string; className: string; id: string; right: number; width: number }> = [];
        if (scrollWidth > innerWidth) {
          document.querySelectorAll('*').forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.right > innerWidth + 1) {
              culprits.push({
                tag: el.tagName,
                id: el.id,
                className: typeof el.className === 'string' ? el.className.slice(0, 100) : '',
                right: Math.round(rect.right),
                width: Math.round(rect.width),
              });
            }
          });
        }
        return {
          scrollWidth,
          innerWidth,
          hasOverflow: scrollWidth > innerWidth,
          culprits: culprits.slice(0, 5),
        };
      });

      expect(
        overflowDetails.hasOverflow,
        `Page ${route} has horizontal overflow: scrollWidth (${overflowDetails.scrollWidth}px) > window.innerWidth (${overflowDetails.innerWidth}px). Culprits: ${JSON.stringify(overflowDetails.culprits, null, 2)}`,
      ).toBe(false);

      // Ensure screenshots folder exists and capture screenshot
      const viewportName = testInfo.project.name;
      const cleanRouteName = route === '/' ? 'home' : route.replace(/\//g, '-').replace(/^-/, '');
      const screenshotDir = path.resolve('test-results/screenshots', viewportName);
      if (!fs.existsSync(screenshotDir)) {
        fs.mkdirSync(screenshotDir, { recursive: true });
      }

      await page.screenshot({
        path: path.join(screenshotDir, `${cleanRouteName}.png`),
        fullPage: false,
      });
    });
  }
});
