import { expect, type Page } from '@playwright/test';

export const PASSWORD = process.env.HRFLOW_DEMO_PASSWORD ?? '';

export async function login(page: Page, username: string) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
}

export async function logout(page: Page) {
  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
}

/** A random future weekday range (Mon-Wed) unlikely to collide between runs. */
export function futureWeek(): { start: string; end: string } {
  const d = new Date();
  d.setDate(d.getDate() + 60 + Math.floor(Math.random() * 200));
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
  const start = d.toISOString().slice(0, 10);
  d.setDate(d.getDate() + 2);
  if (d.getFullYear().toString() !== start.slice(0, 4)) return futureWeek();
  return { start, end: d.toISOString().slice(0, 10) };
}

/** Runs a GraphQL operation as the signed-in user (bypasses the UI). */
export async function gql<T = Record<string, unknown>>(
  page: Page,
  query: string,
): Promise<{ data: T; errors?: { message: string }[] }> {
  return page.evaluate(async (q) => {
    const token = await fetch('/session/token').then((r) => r.text());
    const response = await fetch('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify({ query: q }),
    });
    return response.json();
  }, query);
}

/** Cancels leftover E2E leave requests from earlier (failed) runs. */
export async function cancelE2eLeave(page: Page) {
  const result = await gql<{
    leaveRequests: { items: { id: string; reason: string; canCancel: boolean }[] };
  }>(page, '{ leaveRequests(filter: {scope: MINE}, limit: 100) { items { id reason canCancel } } }');
  for (const item of result.data.leaveRequests.items) {
    if (item.reason === 'Playwright E2E' && item.canCancel) {
      await gql(page, `mutation { cancelLeaveRequest(id: "${item.id}") { id } }`);
    }
  }
}
