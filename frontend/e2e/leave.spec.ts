import { expect, test } from '@playwright/test';
import { cancelE2eLeave, futureWeek, login, logout } from './helpers';

test('employee submits leave, manager approves, balance updates', async ({ page }) => {
  const { start, end } = futureWeek();
  await login(page, 'employee.demo');
  await cancelE2eLeave(page);
  await page.goto('/leave/new');
  await page.getByLabel('Start date').fill(start);
  await page.getByLabel('End date').fill(end);
  await page.getByLabel('Reason (optional)').fill('Playwright E2E');
  await expect(page.getByRole('status').filter({ hasText: 'working day' })).toBeVisible();
  await page.getByRole('button', { name: 'Submit request' }).click();
  await expect(page).toHaveURL(/\/leave$/);
  await expect(page.getByText('Leave request submitted successfully')).toBeVisible();
  await logout(page);

  await login(page, 'manager.demo');
  await page.goto('/approvals');
  const card = page.locator('.MuiCard-root', { hasText: start }).first();
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Approve' }).click();
  await page.getByLabel('Comment (optional)').fill('Approved by E2E');
  await page.getByRole('dialog').getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('Approved.')).toBeVisible();
  await logout(page);

  await login(page, 'employee.demo');
  await page.goto('/leave');
  // Earlier runs leave cancelled rows with the same reason; pick the approved one.
  const row = page
    .getByRole('row')
    .filter({ hasText: 'Playwright E2E' })
    .filter({ hasText: 'Approved by E2E' });
  await expect(row.getByText('Approved', { exact: true })).toBeVisible();
  // Clean up so the dates can be reused: cancel restores the balance.
  await row.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel request' }).click();
  await expect(page.getByText('Leave request cancelled and balance restored.')).toBeVisible();
});

test('rejection requires a comment', async ({ page }) => {
  await login(page, 'manager.demo');
  await page.goto('/approvals');
  const reject = page.getByRole('button', { name: 'Reject' }).first();
  await expect(reject).toBeVisible();
  await reject.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reject' }).click();
  await expect(page.getByText('Please explain your decision.')).toBeVisible();
});
