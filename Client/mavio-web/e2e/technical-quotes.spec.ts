import { expect, test } from '@playwright/test';

test('shows credited quotes with keyboard navigation and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('app-root main .closing-cta').scrollIntoViewIfNeeded();
  const carousel = page.getByRole('region', { name: 'Inspired by Great Minds' });
  await expect(carousel.getByText('Alan Kay', { exact: true })).toBeVisible();
  await expect(carousel.getByRole('link', { name: 'Quotation source' })).toHaveAttribute('href', /science\.psu\.edu/);
  await expect(carousel.getByRole('link', { name: 'Photo by Ryan Johnson' })).toBeVisible();
  await expect(carousel.getByRole('button', { name: /rotation/ })).toHaveCount(0);
  const next = carousel.getByRole('button', { name: 'Next quote' });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(carousel.getByText('Robert C. Martin', { exact: true })).toBeVisible();
  await expect(next).toBeFocused();
  await carousel.getByRole('button', { name: 'Previous quote' }).click();
  await expect(carousel.getByText('Alan Kay', { exact: true })).toBeVisible();
});

test('rotates only in view and pauses after interaction', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const carousel = page.getByRole('region', { name: 'Inspired by Great Minds' });
  await expect(carousel).toHaveCount(0);
  await page.locator('.closing-cta').scrollIntoViewIfNeeded();
  await carousel.scrollIntoViewIfNeeded();
  await expect(carousel.getByText('Alan Kay', { exact: true })).toBeVisible();
  await expect(carousel.locator('.progress span')).toHaveCount(1);
  await page.clock.runFor(11_100);
  await expect(carousel.getByText('Robert C. Martin', { exact: true })).toBeVisible();
  await carousel.getByRole('button', { name: 'Pause rotation' }).click();
  await page.clock.runFor(16_000);
  await expect(carousel.getByText('Robert C. Martin', { exact: true })).toBeVisible();
});

test('filters module quotes and supports touch swipes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await page.goto('/services');
    const carousel = page.getByRole('region', { name: 'Inspired by Great Minds' });
    await expect(carousel.getByText('Robert C. Martin', { exact: true })).toBeVisible();
    const surface = carousel.locator('.editorial');
    await surface.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, clientX: 280, clientY: 400 });
    await surface.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true, clientX: 110, clientY: 405 });
    await expect(carousel.getByText('Martin Fowler', { exact: true })).toBeVisible();

    await page.goto('/products');
    await expect(carousel.getByText('Don Norman', { exact: true })).toBeVisible();
    await expect(carousel.getByRole('button', { name: 'Next quote' })).toHaveCount(0);
  } finally {
    await context.close();
  }
});
