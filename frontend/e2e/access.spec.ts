import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('employee cannot open HR-only pages or see restricted navigation', async ({ page }) => {
  await login(page, 'employee.demo');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'Administration' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Reports' })).toHaveCount(0);
  await page.goto('/employees/new');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});

test('API rejects unauthorized mutations even when the UI is bypassed', async ({ page }) => {
  await login(page, 'employee.demo');
  const result = await page.evaluate(async () => {
    const token = await fetch('/session/token').then((r) => r.text());
    const response = await fetch('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify({
        query:
          'mutation { createEmployee(input: {firstName: "X", lastName: "Y", email: "x@y.example", hireDate: "2026-01-01"}) { id } }',
      }),
    });
    return response.json();
  });
  expect(result.errors[0].extensions.code).toBe('FORBIDDEN');
});

test('manager sees only their reporting line and no salaries of others', async ({ page }) => {
  await login(page, 'manager.demo');
  const result = await page.evaluate(async () => {
    const token = await fetch('/session/token').then((r) => r.text());
    const response = await fetch('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify({
        query: '{ viewer { employee { id } } employees(limit: 100) { total items { id salary } } }',
      }),
    });
    return response.json();
  });
  const me = result.data.viewer.employee.id;
  expect(result.data.employees.total).toBeLessThan(500);
  for (const e of result.data.employees.items) {
    if (e.id !== me) expect(e.salary).toBeNull();
  }
});

test('private documents: allowed download works, HR-only document is not reachable', async ({ page }) => {
  await login(page, 'employee.demo');
  await page.goto('/documents');
  await expect(page.getByRole('link', { name: 'Employee Handbook 2026', exact: true })).toBeVisible();
  await expect(page.getByText('Compensation Bands (Confidential)')).toHaveCount(0);
  const statuses = await page.evaluate(async () => {
    const token = await fetch('/session/token').then((r) => r.text());
    const docs = await fetch('/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify({
        query: '{ documents(filter: {search: "Handbook"}) { items { downloadUrl } } }',
      }),
    }).then((r) => r.json());
    const allowed = await fetch(docs.data.documents.items[0].downloadUrl);
    // Document 9 is "Compensation Bands (Confidential)" (hr_only) in the seed.
    const denied = await fetch('/api/documents/9/download');
    return { allowed: allowed.status, type: allowed.headers.get('content-type'), denied: denied.status };
  });
  expect(statuses.allowed).toBe(200);
  expect(statuses.type).toContain('application/pdf');
  expect(statuses.denied).toBe(404);
});
