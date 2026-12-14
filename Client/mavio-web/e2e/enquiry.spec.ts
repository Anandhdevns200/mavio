import { expect, test } from '@playwright/test';

test('public navigation and consent validation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Transforming ideas into powerful digital experiences/ })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Get a Quote' }).click();
  await expect(page.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByRole('alert')).toContainText('Enter your name');
});

test('submits an enquiry that an authenticated administrator can find', async ({ page }) => {
  const email = process.env['MAVIO_E2E_ADMIN_EMAIL'];
  const password = process.env['MAVIO_E2E_ADMIN_PASSWORD'];
  test.skip(!email || !password, 'Requires the API, PostgreSQL, and a provisioned administrator.');
  await page.goto('/quotation');
  await page.getByLabel('Your name').fill('Playwright customer');
  await page.getByLabel('Email', { exact: true }).fill('customer@example.test');
  await page.getByLabel('Required service').selectOption('Other');
  await page.getByLabel('Project description').fill('We need a purchase approval portal.');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Send request' }).click();
  const receipt = page.getByRole('status').filter({ hasText: 'Your request was received' });
  await expect(receipt).toBeVisible();
  const reference = await receipt.locator('strong').innerText();

  await page.goto('/admin');
  await page.getByLabel('Email').fill(email!);
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Search', { exact: true }).fill(reference);
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await page.locator('.enquiries').getByRole('button', { name: reference }).click();
  await expect(page.getByText('We need a purchase approval portal.')).toBeVisible();
});
