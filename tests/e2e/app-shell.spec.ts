import { test, expect } from '@playwright/test';

/**
 * App shell E2E smoke test.
 *
 * Per TEST_STRATEGY.md §6 — critical user flows at E2E level.
 * P0-S1: Verifies the app shell loads and unauthenticated users
 * are redirected to the login page.
 */

test.describe('App shell smoke test', () => {
  test('root redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto('/');

    // Should be redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login');

    // Page should load without error
    await expect(page).toHaveTitle(/NotaSys/);

    // Login heading should be visible
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  });

  test('health endpoint returns ok', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);

    const body = (await response.json()) as { status: string };
    expect(body.status).toBe('ok');
  });
});
