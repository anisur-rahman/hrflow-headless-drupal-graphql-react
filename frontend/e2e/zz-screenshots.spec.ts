import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { login } from './helpers';

// Regenerates the documentation gallery (docs/screenshots):
//   SCREENSHOTS=1 npx playwright test zz-screenshots
test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to regenerate documentation screenshots.');
test.describe.configure({ mode: 'serial' });

const OUT = '../docs/screenshots';
const DRUPAL = 'https://hrflow-headless.ddev.site';

async function shot(page: Page, path: string, name: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('HR administrator', async ({ page }) => {
    await page.goto('/login');
    await page.screenshot({ path: `${OUT}/app/01-login.png` });
    await login(page, 'hradmin.demo');
    await shot(page, '/dashboard', 'app/02-dashboard');
    await shot(page, '/employees', 'app/03-employees');
    await page
      .getByRole('link', { name: /\w+ \w+/ })
      .filter({ has: page.locator('xpath=self::a[contains(@href,"/employees/")]') })
      .first()
      .click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/app/04-employee-profile.png` });
    await shot(page, '/employees/new', 'app/05-employee-form');
    await shot(page, '/departments', 'app/06-departments');
    await shot(page, '/positions', 'app/07-positions');
    await shot(page, '/locations', 'app/08-locations');
    await shot(page, '/organization-chart', 'app/09-org-chart');
    await shot(page, '/recruitment', 'app/10-recruitment-pipeline');
    await shot(page, '/recruitment/jobs', 'app/11-job-postings');
    await shot(page, '/onboarding', 'app/12-onboarding-list');
    await shot(page, '/leave', 'app/13-leave');
    await shot(page, '/documents', 'app/17-documents');
    await shot(page, '/notifications', 'app/19-notifications');
    await shot(page, '/reports', 'app/20-reports');
    await shot(page, '/settings', 'app/21-admin-users');
    await page.getByRole('tab', { name: 'System settings' }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/app/22-admin-settings.png` });
    await page.getByRole('tab', { name: 'Audit log' }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/app/23-audit-log.png` });
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await shot(page, '/dashboard', 'app/25-dashboard-dark');
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
  });

  test('manager', async ({ page }) => {
    await login(page, 'manager.demo');
    await shot(page, '/approvals', 'app/18-approvals');
    await shot(page, '/leave/calendar', 'app/15-leave-calendar');
  });

  test('employee', async ({ page }) => {
    await login(page, 'employee.demo');
    await shot(page, '/dashboard', 'app/24-employee-dashboard');
    await shot(page, '/leave/new', 'app/14-leave-request');
    await shot(page, '/benefits', 'app/16-benefits');
    await shot(page, '/profile', 'app/26-profile');
    await page.goto('/onboarding');
    await page.getByRole('button', { name: /Resume|Start onboarding|View/ }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/app/27-onboarding-wizard.png` });
  });

  test('Drupal admin', async ({ page }) => {
    const pass = readFileSync('../.env', 'utf8').match(/HRFLOW_ADMIN_PASSWORD=(.*)/)?.[1] ?? '';
    await page.goto(`${DRUPAL}/user/login`);
    await page.screenshot({ path: `${OUT}/admin/01-login.png` });
    await page.fill('#edit-name', 'admin');
    await page.fill('#edit-pass', pass);
    await page.click('#edit-submit');
    await shot(page, `${DRUPAL}/admin/hrflow`, 'admin/02-hrflow-dashboard');
    await shot(page, `${DRUPAL}/admin/people`, 'admin/03-people');
    await shot(page, `${DRUPAL}/admin/people/roles`, 'admin/04-roles');
    await shot(page, `${DRUPAL}/admin/modules?search=hrflow`, 'admin/05-modules');
    await shot(page, `${DRUPAL}/admin/reports/status`, 'admin/06-status-report');
  });
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test('employee on a phone', async ({ page }) => {
    await page.goto('/login');
    await page.screenshot({ path: `${OUT}/mobile/01-login.png` });
    await login(page, 'employee.demo');
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/mobile/02-dashboard.png` });
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/mobile/03-navigation.png` });
    await page.keyboard.press('Escape');
    await shot(page, '/leave/new', 'mobile/04-leave-request');
    await shot(page, '/benefits', 'mobile/05-benefits');
    await shot(page, '/documents', 'mobile/06-documents');
  });
});
