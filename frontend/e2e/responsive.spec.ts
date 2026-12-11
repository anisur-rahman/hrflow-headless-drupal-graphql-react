import { expect, test } from '@playwright/test';
import { login } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('mobile layout uses a navigation drawer without horizontal scrolling', async ({ page }) => {
  await login(page, 'employee.demo');
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Leave' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Leave' })).toBeVisible();
});
