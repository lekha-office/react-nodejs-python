import { test, expect } from '@playwright/test';

test.describe('Offline-First Zero-Build React PWA Boilerplate', () => {
  test('renders all routes via History API, toggles theme, and creates offline notes', async ({
    page,
    context,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore expected network error logs triggered intentionally while context.setOffline(true)
        if (!text.includes('ERR_INTERNET_DISCONNECTED') && !text.includes('Failed to load resource')) {
          consoleErrors.push(text);
        }
      }
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('React PWA Boilerplate');
    await expect(page.getByTestId('network-status')).toContainText('Online');

    // Client-side navigation to PWA Lab
    await page.getByRole('link', { name: 'PWA Lab' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'PWA & Offline Diagnostics Lab'
    );

    // Client-side navigation to Settings and theme switching
    await page.getByRole('link', { name: 'Settings' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Settings');
    await page.getByTestId('theme-dark-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByTestId('theme-light-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Client-side navigation to Offline Notes demo
    await page.getByRole('link', { name: 'Offline Notes' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Offline-First Notes');

    // Simulate going offline
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByTestId('network-status')).toContainText('Offline');
    await expect(page.getByTestId('offline-banner')).toBeVisible();

    // Create a note while offline
    await page.locator('#note-title').fill('Created While Offline');
    await page.locator('#note-content').fill('Stored in IndexedDB');
    await page.getByTestId('add-note-btn').click();

    await expect(page.getByText('Created While Offline')).toBeVisible();
    await expect(page.getByTestId('pending-sync-badge')).toContainText('1 pending sync');

    // Restore online
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByTestId('network-status')).toContainText('Online');

    // Authenticate with seeded demo user on /login and sync
    await page.getByRole('link', { name: 'Sign in' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Sign In');
    await page.locator('#email').fill('demo@example.com');
    await page.locator('#password').fill('DemoPassword123!');
    await page.locator('button[type="submit"]').click();

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Offline-First Notes');
    await expect(page.getByText('Welcome to Offline-First React PWA')).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('serves manifest, service worker, vendor ESM, shared ESM, and /app-config headers', async ({
    request,
  }) => {
    const cfgRes = await request.get('/app-config');
    expect(cfgRes.status()).toBe(200);
    expect(cfgRes.headers()['cache-control']).toContain('no-store');
    const body = await cfgRes.json();
    expect(body.success).toBe(true);
    expect(body.data.apiBaseUrl).toBe('/api');
    expect(body.data.appName).toBe('React PWA Boilerplate');

    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    expect(manifestRes.headers()['cache-control']).toContain('no-store');
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('React PWA Boilerplate');

    const swRes = await request.get('/service-worker.js');
    expect(swRes.status()).toBe(200);
    expect(swRes.headers()['cache-control']).toContain('no-store');

    const vendorRes = await request.get('/vendor/react.js');
    expect(vendorRes.status()).toBe(200);
    expect(vendorRes.headers()['cache-control']).toContain('immutable');

    const sharedRes = await request.get('/shared/index.js');
    expect(sharedRes.status()).toBe(200);
  });
});
