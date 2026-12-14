import { expect, test } from '@playwright/test';

test('shows the logo and imagery and opens technology insights on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  for (const asset of ['header .brand img', '.hero-image']) {
    await expect.poll(() => page.locator(asset).evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
  }
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByRole('heading', { name: 'Technology insights' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(3);
  await page.getByText('Read the takeaway', { exact: true }).first().click();
  await expect(page.getByText(/rehearse backup and restore/)).toBeVisible();
});
