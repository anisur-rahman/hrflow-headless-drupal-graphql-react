import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('onboarding wizard validates, saves and resumes', async ({ page }) => {
  await login(page, 'employee.demo');
  await page.goto('/onboarding');
  const start = page.getByRole('button', { name: /Start onboarding|Resume|View/ });
  await start.click();
  await expect(page).toHaveURL(/\/onboarding\/\d+/);
  // Resuming lands on the last step; jump back to step 1 via the stepper.
  await page.getByRole('button', { name: 'Personal information' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /Personal information/ })).toBeVisible();

  // Client-side validation.
  await page.getByLabel('Date of birth').fill('');
  await page.getByRole('button', { name: 'Save & continue' }).click();
  await expect(page.getByText('Use a valid date.')).toBeVisible();

  await page.getByLabel('Date of birth').fill('1990-05-17');
  await page.getByLabel('Marital status').click();
  await page.getByRole('option', { name: 'Married' }).click();
  await page.getByRole('button', { name: 'Save & continue' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /Contact information/ })).toBeVisible();

  await page.getByLabel('Mobile phone').fill('(555) 222-3333');
  await page.getByRole('button', { name: 'Save & exit' }).click();
  await expect(page).toHaveURL(/\/onboarding$/);

  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /Contact information/ })).toBeVisible();
  await expect(page.getByLabel('Mobile phone')).toHaveValue('(555) 222-3333');
});
