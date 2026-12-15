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


test('opens only the hovered desktop dropdown and keeps its links reachable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const services = page.locator('summary').filter({ hasText: /^Services$/ });
  const products = page.locator('summary').filter({ hasText: /^Products$/ });
  const allServices = page.getByRole('link', { name: 'All services', exact: true });
  const allProducts = page.getByRole('link', { name: 'All products', exact: true });

  await services.hover();
  await expect(allServices).toBeVisible();
  await services.click();
  await expect(allServices).toBeVisible();
  await products.hover();
  await expect(allProducts).toBeVisible();
  await expect(allServices).toBeHidden();
  await allProducts.hover();
  await expect(allProducts).toBeVisible();
  await page.locator('.site-header').getByRole('link', { name: 'About Us', exact: true }).hover();
  await expect(allProducts).toBeHidden();

  await services.focus();
  await page.keyboard.press('Enter');
  await expect(allServices).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(allServices).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(allServices).toBeHidden();
  await expect(services).toBeFocused();
});

test.describe('touch navigation', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('opens a single submenu with a tap', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await nav.getByText('Services', { exact: true }).tap();
    await expect(nav.getByRole('link', { name: 'All services' })).toBeVisible();
    await nav.getByText('Products', { exact: true }).tap();
    await expect(nav.getByRole('link', { name: 'All services' })).toBeHidden();
    await nav.getByRole('link', { name: 'All products' }).tap();
    await expect(page.getByRole('heading', { name: 'Products', exact: true })).toBeVisible();
    await expect(nav).toBeHidden();
  });
});
