import { expect, test } from '@playwright/test';

test('supports keyboard navigation and service and product preselection', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.locator('summary').filter({ hasText: 'Services' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'API Development and Integration', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'API Development and Integration' })).toBeVisible();
  await page.getByRole('link', { name: 'Request a quotation', exact: true }).click();
  await expect(page.getByLabel('Required service')).toHaveValue('API development and integration');
  await page.goto('/products/flow');
  await page.getByRole('link', { name: 'Register interest' }).click();
  await expect(page.getByLabel('Required service')).toHaveValue('MAVIO Flow');
  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('follows the system theme and persists an explicit selection on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  const theme = page.getByLabel('Theme');
  await theme.selectOption('light');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(theme).toHaveValue('light');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
