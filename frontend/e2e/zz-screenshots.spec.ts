import { test } from '@playwright/test';
import { login } from './helpers';

// Generates documentation screenshots: SCREENSHOTS=1 npx playwright test zz-screenshots
test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to regenerate documentation screenshots.');
test.use({ viewport: { width: 1440, height: 900 } });

const shots: [string, string, string][] = [
  ['hradmin.demo', '/dashboard', 'dashboard'],
  ['hradmin.demo', '/employees', 'employees'],
  ['hradmin.demo', '/organization-chart', 'org-chart'],
  ['recruiter.demo', '/recruitment', 'recruitment-pipeline'],
  ['hradmin.demo', '/reports', 'reports'],
  ['manager.demo', '/approvals', 'approvals'],
  ['employee.demo', '/leave/new', 'leave-request'],
  ['employee.demo', '/leave/calendar', 'leave-calendar'],
  ['employee.demo', '/benefits', 'benefits'],
];

test('capture', async ({ page }) => {
  await page.goto('/login');
  await page.screenshot({ path: '../docs/screenshots/login.png' });
  let current = '';
  for (const [user, path, name] of shots) {
    if (user !== current) {
      await page.context().clearCookies();
      await login(page, user);
      current = user;
    }
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);
    await page.screenshot({ path: `../docs/screenshots/${name}.png` });
  }
  await page.goto('/onboarding');
  await page.getByRole('button', { name: /Resume|Start onboarding|View/ }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  await page.screenshot({ path: '../docs/screenshots/onboarding-wizard.png' });
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  await page.screenshot({ path: '../docs/screenshots/dashboard-dark.png' });
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
});
