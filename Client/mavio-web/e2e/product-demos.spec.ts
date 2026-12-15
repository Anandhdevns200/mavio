import { expect, test } from '@playwright/test';

for (const [id, name] of [['flow', 'MAVIO Flow'], ['connect', 'MAVIO Connect']]) {
  test('shows verified demo and product screenshots for ' + name, async ({ page }) => {
    await page.goto('/products/' + id);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Launch Live Demo' })).toHaveAttribute('href', new RegExp('^https://mavio-' + id + '-[a-z0-9]+\\.onrender\\.com$'));
    const dashboard = page.getByRole('img', { name: name + ' dashboard with fictional demo data' });
    await expect(dashboard).toBeVisible();
    expect(await dashboard.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return img.naturalWidth;
    })).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { name: 'Business benefits' })).toBeVisible();
    await page.getByRole('link', { name: 'Register interest' }).click();
    await expect(page.getByLabel('Required service')).toHaveValue(name);
  });
}

test('keeps Inventory as a concept until its deployment is verified', async ({ page }) => {
  await page.goto('/products/inventory');
  await expect(page.getByRole('heading', { name: 'MAVIO Inventory' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Launch Live Demo' })).toHaveCount(0);
});
