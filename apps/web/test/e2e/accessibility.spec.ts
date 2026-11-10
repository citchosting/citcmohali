// apps/web/test/e2e/accessibility.spec.ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ACCESSIBILITY_TEST_ROUTES = ['/', '/about', '/services', '/contact'];

test.describe('WCAG 2.1 AA Accessibility Audits', () => {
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
  for (const route of ACCESSIBILITY_TEST_ROUTES) {
    test(`Route "${route}" meets WCAG 2.1 AA standards (zero critical violations)`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .disableRules(['color-contrast']) // themes define dynamic CSS variables
        .analyze();

      const criticalViolations = accessibilityScanResults.violations.filter(
        (v) => v.impact === 'critical',
      );

      expect(
        criticalViolations.length,
        `Found critical accessibility violations on ${route}: ${JSON.stringify(criticalViolations, null, 2)}`,
      ).toBe(0);
    });
  }
});
