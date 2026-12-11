import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('HR creates, finds and edits an employee', async ({ page }) => {
  const suffix = Date.now().toString().slice(-6);
  await login(page, 'hr.demo');
  await page.goto('/employees/new');
  await page.getByLabel('First name').fill('Playwright');
  await page.getByLabel('Last name').fill(`Tester${suffix}`);
  await page.getByLabel('Work email').fill(`pw.tester.${suffix}@hrflow.example`);
  await page.getByLabel('Department').click();
  await page.getByRole('option', { name: 'Engineering' }).click();
  await page.getByLabel('Position').click();
  await page.getByRole('option').first().click();
  await page.getByLabel('Hire date').fill('2026-12-01');
  await page.getByLabel('Annual salary (USD)').fill('98000');
  await page.getByRole('button', { name: 'Create employee' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Playwright Tester${suffix}` })).toBeVisible();
  await expect(page.getByText('$98,000')).toBeVisible();

  await page.goto('/employees');
  await page.getByLabel('Search', { exact: true }).fill(`Tester${suffix}`);
  await expect(page.getByRole('link', { name: `Playwright Tester${suffix}` })).toBeVisible();
  await expect(page.getByText(/1 employees match/)).toBeVisible();

  await page.getByRole('link', { name: `Playwright Tester${suffix}` }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Phone').fill('(555) 123-4567');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('(555) 123-4567')).toBeVisible();
});

test('client-side validation blocks invalid employee data', async ({ page }) => {
  await login(page, 'hr.demo');
  await page.goto('/employees/new');
  await page.getByLabel('Work email').fill('not-an-email');
  await page.getByRole('button', { name: 'Create employee' }).click();
  await expect(page.getByText('First name is required.')).toBeVisible();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Choose a department.')).toBeVisible();
});
