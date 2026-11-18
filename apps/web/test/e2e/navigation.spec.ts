// apps/web/test/e2e/navigation.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Navigation & Off-Canvas Drawer QA', () => {
  test.beforeEach(async ({ context }) => {
    // Dismiss cookie consent banner so it does not intercept clicks
    await context.addCookies([
      {
        name: 'citc_cookie_consent',
        value: 'all',
        domain: 'localhost',
        path: '/',
      },
    ]);
  });

  test('Header renders branding and key elements', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const header = page.locator('header');
    await expect(header).toBeVisible();

    // Verify logo link using first() to target the primary brand element
    const logoLink = header.locator('a[href="/"]').first();
    await expect(logoLink).toBeVisible();
  });

  test('Mobile drawer opens on hamburger click and closes on Escape', async ({ page }, testInfo) => {
    await page.goto('/', { waitUntil: 'load' });

    const isMobileOrTablet = ['mobile-360', 'tablet-768'].includes(testInfo.project.name);

    if (isMobileOrTablet) {
      // Wait for React hydration so onClick handlers are bound
      await page.waitForSelector('header[data-hydrated="true"]', { timeout: 15000 });

      const hamburger = page.locator('header button[aria-label="Open menu"]');
      await expect(hamburger).toBeVisible();

      // Click to open mobile drawer
      await hamburger.click();

      // Check drawer panel is visible
      const closeButton = page.locator('button[aria-label="Close navigation"]');
      await expect(closeButton).toBeVisible({ timeout: 5000 });

      // Press Escape key
      await page.keyboard.press('Escape');

      // Drawer close button should no longer be visible
      await expect(closeButton).not.toBeVisible({ timeout: 5000 });
    } else {
      // On desktop (1024px+), main nav links should be visible
      const desktopNav = page.locator('nav[aria-label="Main Navigation"]');
      await expect(desktopNav).toBeVisible();
    }
  });
});
