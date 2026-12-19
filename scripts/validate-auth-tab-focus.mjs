import { createRequire } from 'node:module';

const require = createRequire(new URL('../.local/browser/package.json', import.meta.url));
const { chromium, expect: playwrightExpect } = require('@playwright/test');
const expect = playwrightExpect.configure({ timeout: 20000 });

const base = process.env.BASE_URL ?? 'http://127.0.0.1:15117';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge', headless: false });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const sessionStatuses = [];
  page.on('response', response => {
    if (response.url().includes('/api/auth/me')) sessionStatuses.push(response.status());
  });

  const initialSessionCheck = page.waitForResponse(response => response.url().includes('/api/auth/me') && response.status() === 401);
  await page.goto(base);
  await initialSessionCheck;
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Display name').fill('Tab focus regression');
  await page.getByLabel('Email').fill('tab-focus@example.test');
  await page.getByLabel('Password').fill('not-submitted-test-password');

  // Let the session query become stale, then reproduce the browser visibility lifecycle
  // observed during a tab switch. This Edge process cannot hide a tab through OS focus.
  await page.waitForTimeout(16000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    window.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    window.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => sessionStatuses.length).toBeGreaterThan(1);
  expect(sessionStatuses.at(-1)).toBe(401);

  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect(page.getByLabel('Display name')).toHaveValue('Tab focus regression');
  await expect(page.getByLabel('Email')).toHaveValue('tab-focus@example.test');
  await expect(page.getByLabel('Password')).toHaveValue('not-submitted-test-password');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toHaveCount(0);
  console.log(JSON.stringify({ passed: true, edgeVisibilityLifecycleRefetch: true, sessionStatuses, registrationValuesPreserved: true }));
  await context.close();
} finally {
  await browser.close();
}
