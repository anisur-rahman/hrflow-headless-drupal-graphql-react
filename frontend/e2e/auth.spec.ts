import { expect, test } from '@playwright/test';
import { login, logout } from './helpers';

test('rejects invalid credentials', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill('employee.demo');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid username or password');
});

test('redirects anonymous users to login and back after sign in', async ({ page }) => {
  await page.goto('/leave');
  await expect(page).toHaveURL(/\/login\?redirect=%2Fleave/);
  await page.getByLabel('Username').fill('employee.demo');
  await page.getByLabel('Password').fill(process.env.HRFLOW_DEMO_PASSWORD ?? '');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Leave' })).toBeVisible();
});

test('login and logout', async ({ page }) => {
  await login(page, 'employee.demo');
  await logout(page);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
});
