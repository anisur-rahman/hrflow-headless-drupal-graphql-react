import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { login } from './helpers';

const pages = [
  '/dashboard',
  '/employees',
  '/leave',
  '/leave/new',
  '/approvals',
  '/documents',
  '/benefits',
  '/organization-chart',
  '/onboarding',
];

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(
    serious.map(
      (v) =>
        `${page.url()} ${v.id}: ${v.help} -> ${v.nodes
          .map((n) => n.target.join(' '))
          .slice(0, 3)
          .join(' | ')}`,
    ),
  ).toEqual([]);
}

test('login page has no serious accessibility violations', async ({ page }) => {
  await page.goto('/login');
  await audit(page);
});

test('main pages have no serious accessibility violations', async ({ page }) => {
  await login(page, 'hradmin.demo');
  for (const path of pages) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await audit(page);
  }
});

test('dark mode has no serious accessibility violations', async ({ page }) => {
  await login(page, 'employee.demo');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.waitForLoadState('networkidle');
  // Let color transitions finish before measuring contrast.
  await page.waitForTimeout(600);
  await audit(page);
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
});
