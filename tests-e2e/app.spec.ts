import { test, expect } from '@playwright/test';

test.describe('Offline-First Zero-Build React PWA Boilerplate', () => {
  test('renders touch-first routes, Quick Actions BottomSheet, theme modes, and offline notes', async ({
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
    await expect(page.getByTestId('bottom-tab-bar')).toBeVisible();

    // Quick Actions BottomSheet opens and navigates cleanly
    await page.getByTestId('quick-actions-btn').click();
    await expect(page.getByTestId('quick-actions-sheet')).toBeVisible();
    await page.getByRole('button', { name: /Open PWA Diagnostics Lab/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'PWA & Offline Diagnostics Lab'
    );

    // Switch swipeable diagnostics tabs cleanly
    await page.getByRole('tab', { name: 'Health Probe' }).click();
    await expect(page.getByText('Server Health Probe')).toBeVisible();

    // Bottom Tab Bar navigation to Settings and theme switching (4 surface themes + light/dark mode + Theme Settings dialog)
    await page.getByTestId('bottom-tab-bar').getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Settings');
    await expect(page.locator('html')).toHaveAttribute('data-theme-style', 'glass-3d');

    await page.getByTestId('theme-style-glass-flat').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme-style', 'glass-flat');
    const flatCardBorder = await page
      .locator('.surface-card')
      .first()
      .evaluate((el) => getComputedStyle(el).borderImageSource);
    expect(flatCardBorder).toContain('/themes/glassmorphism/glass-card-light.webp');

    await page.getByTestId('theme-style-glass-135-3d').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme-style', 'glass-135-3d');
    const diag3dLightBorder = await page
      .locator('.surface-card')
      .first()
      .evaluate((el) => getComputedStyle(el).borderImageSource);
    expect(diag3dLightBorder).toContain('/themes/glassmorphism-135-3d/glass-card-light.webp');

    await page.getByTestId('theme-style-glass-135-flat').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme-style', 'glass-135-flat');
    const diagFlatLightBorder = await page
      .locator('.surface-card')
      .first()
      .evaluate((el) => getComputedStyle(el).borderImageSource);
    expect(diagFlatLightBorder).toContain('/themes/glassmorphism-135/glass-card-light.webp');

    await page.getByTestId('theme-dark-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByTestId('theme-switch')).toHaveAttribute('aria-checked', 'true');
    const diagFlatDarkBorder = await page
      .locator('.surface-card')
      .first()
      .evaluate((el) => getComputedStyle(el).borderImageSource);
    expect(diagFlatDarkBorder).toContain('/themes/glassmorphism-135/glass-card-dark.webp');

    await page.getByTestId('open-theme-settings-dialog').click();
    await expect(page.getByTestId('theme-settings-dialog')).toBeVisible();
    await page.getByTestId('dialog-theme-style-glass-135-3d').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme-style', 'glass-135-3d');
    await page.getByRole('button', { name: 'Done' }).click();
    const diag3dDarkBorder = await page
      .locator('.surface-card')
      .first()
      .evaluate((el) => getComputedStyle(el).borderImageSource);
    expect(diag3dDarkBorder).toContain('/themes/glassmorphism-135-3d/glass-card-dark.webp');

    await page.getByTestId('theme-style-glass-3d').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme-style', 'glass-3d');
    await page.getByTestId('theme-light-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.getByTestId('theme-switch')).toHaveAttribute('aria-checked', 'false');

    // Bottom Tab Bar navigation to Offline Notes
    await page.getByTestId('bottom-tab-bar').getByRole('link', { name: 'Offline Notes' }).click();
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

    // Edit note via touch BottomSheet
    await page.getByRole('button', { name: 'Edit note' }).first().click();
    await expect(page.getByTestId('edit-note-sheet')).toBeVisible();
    await page.locator('#edit-note-title').fill('Edited While Offline');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Edited While Offline')).toBeVisible();

    // Filter notes with swipeable SegmentedTabs
    await page.getByRole('tab', { name: /Pending/ }).click();
    await expect(page.getByText('Edited While Offline')).toBeVisible();
    await page.getByRole('tab', { name: /All/ }).click();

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

  test('enforces mobile touchscreen ergonomics (>= 44px targets, <= 15% sticky chrome, no overflow)', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();

    try {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('React PWA Boilerplate');

      // Verify zero horizontal overflow on 390px mobile viewport
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow).toBe(false);

      // Verify aggregate sticky top bar + bottom tab bar <= 15% of 844px mobile viewport
      const headerBox = await page.locator('header').boundingBox();
      const tabBarBox = await page.getByTestId('bottom-tab-bar').boundingBox();
      expect(headerBox).not.toBeNull();
      expect(tabBarBox).not.toBeNull();
      const aggregateStickyHeight = (headerBox?.height || 0) + (tabBarBox?.height || 0);
      expect(aggregateStickyHeight).toBeLessThanOrEqual(844 * 0.15);

      // Verify Quick Actions button and Bottom Tab links meet >= 44px touch target height
      const quickActionsBox = await page.getByTestId('quick-actions-btn').boundingBox();
      expect(quickActionsBox?.height || 0).toBeGreaterThanOrEqual(44);
      expect(quickActionsBox?.width || 0).toBeGreaterThanOrEqual(44);

      const tabLinks = page.getByTestId('bottom-tab-bar').getByRole('link');
      const tabCount = await tabLinks.count();
      expect(tabCount).toBe(4);
      for (let i = 0; i < tabCount; i++) {
        const box = await tabLinks.nth(i).boundingBox();
        expect(box?.height || 0).toBeGreaterThanOrEqual(44);
      }

      // Verify primary inputs and Add Note CTA on /notes meet >= 48px touch height
      await tabLinks.nth(1).tap();
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Offline-First Notes');
      const titleInputBox = await page.locator('#note-title').boundingBox();
      const addBtnBox = await page.getByTestId('add-note-btn').boundingBox();
      expect(titleInputBox?.height || 0).toBeGreaterThanOrEqual(48);
      expect(addBtnBox?.height || 0).toBeGreaterThanOrEqual(48);

      // Verify Touchscreen Text Selection Policy (unselectable by default, selectable where copy/paste is needed)
      const selectionPolicy = await page.evaluate(() => {
        const getUserSelect = (selector: string) => {
          const el = document.querySelector(selector);
          return el ? getComputedStyle(el).userSelect : null;
        };
        return {
          body: getUserSelect('body'),
          heading: getUserSelect('h1'),
          tabLink: getUserSelect('[data-testid="bottom-tab-bar"] a'),
          noteTitleInput: getUserSelect('#note-title'),
          noteBodyTextarea: getUserSelect('#note-content'),
          infoNotice: getUserSelect('[data-message-type="info"]'),
        };
      });
      expect(selectionPolicy.body).toBe('none');
      expect(selectionPolicy.heading).toBe('none');
      expect(selectionPolicy.tabLink).toBe('none');
      expect(selectionPolicy.noteTitleInput).toBe('text');
      expect(selectionPolicy.noteBodyTextarea).toBe('text');
      expect(selectionPolicy.infoNotice).toBe('text');

      // Verify diagnostic output and popup toast message text are selectable while dismiss button stays unselectable
      await tabLinks.nth(2).tap();
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        'PWA & Offline Diagnostics Lab'
      );
      await page.getByRole('tab', { name: 'Health Probe' }).tap();
      const diagnosticSelect = await page
        .getByTestId('health-diagnostic-output')
        .evaluate((el) => getComputedStyle(el).userSelect);
      expect(diagnosticSelect).toBe('text');

      await page.getByRole('button', { name: 'Refresh All' }).tap();
      const toastMsg = page.locator('.glass-toast p').first();
      await expect(toastMsg).toBeVisible();
      const toastTextSelect = await toastMsg.evaluate((el) => getComputedStyle(el).userSelect);
      const toastDismissSelect = await page
        .locator('.glass-toast button')
        .first()
        .evaluate((el) => getComputedStyle(el).userSelect);
      expect(toastTextSelect).toBe('text');
      expect(toastDismissSelect).toBe('none');

      // Verify zero live GPU backdrop-filter or filter: blur(...) passes remain anywhere in the DOM
      const liveBlurCount = await page.evaluate(() => {
        let count = 0;
        const nodes = document.querySelectorAll('*');
        for (const el of nodes) {
          const cs = getComputedStyle(el);
          if (cs.backdropFilter && cs.backdropFilter !== 'none') count++;
          if (cs.filter && cs.filter.includes('blur(')) count++;
        }
        return count;
      });
      expect(liveBlurCount).toBe(0);

      // Verify 9-patch WebP border-image is bound cleanly on cards and backdrop canvas
      const glassBindings = await page.evaluate(() => {
        const bg = document.querySelector('.liquid-ambient-canvas');
        const card = document.querySelector('.surface-card');
        return {
          canvasBg: bg ? getComputedStyle(bg).backgroundImage : '',
          cardBorderImage: card ? getComputedStyle(card).borderImageSource : '',
        };
      });
      expect(glassBindings.canvasBg).toContain('.webp');
      expect(glassBindings.cardBorderImage).toContain('.webp');
    } finally {
      await context.close();
    }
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
    expect(sharedRes.headers()['cache-control']).toContain('no-cache');

    const cssRes = await request.get('/app.css');
    expect(cssRes.status()).toBe(200);
    expect(cssRes.headers()['cache-control']).toContain('no-cache');

    const appJsRes = await request.get('/src/App.js');
    expect(appJsRes.status()).toBe(200);
    expect(appJsRes.headers()['cache-control']).toContain('no-cache');

    for (const asset of [
      '/themes/liquid-glass/ambient-light.webp',
      '/themes/liquid-glass/ambient-dark.webp',
      '/themes/liquid-glass/glass-card-light.webp',
      '/themes/liquid-glass/glass-card-hover-light.webp',
      '/themes/liquid-glass/glass-card-dark.webp',
      '/themes/liquid-glass/glass-card-hover-dark.webp',
      '/themes/liquid-glass/glass-bar-light.webp',
      '/themes/liquid-glass/glass-sheet-light.webp',
      '/themes/liquid-glass/glass-control-light.webp',
      '/themes/liquid-glass/glass-well-light.webp',
      '/themes/liquid-glass/glass-brand-light.webp',
      '/themes/liquid-glass/glass-brand-dark.webp',
      '/themes/glassmorphism/glass-card-light.webp',
      '/themes/glassmorphism/glass-card-hover-light.webp',
      '/themes/glassmorphism/glass-card-dark.webp',
      '/themes/glassmorphism/glass-bar-light.webp',
      '/themes/glassmorphism/glass-sheet-light.webp',
      '/themes/glassmorphism/glass-control-light.webp',
      '/themes/glassmorphism/glass-well-light.webp',
      '/themes/glassmorphism/glass-brand-light.webp',
      '/themes/glassmorphism-135-3d/glass-card-light.webp',
      '/themes/glassmorphism-135-3d/glass-card-hover-light.webp',
      '/themes/glassmorphism-135-3d/glass-card-dark.webp',
      '/themes/glassmorphism-135-3d/glass-bar-light.webp',
      '/themes/glassmorphism-135-3d/glass-sheet-light.webp',
      '/themes/glassmorphism-135-3d/glass-control-light.webp',
      '/themes/glassmorphism-135-3d/glass-well-light.webp',
      '/themes/glassmorphism-135-3d/glass-brand-light.webp',
      '/themes/glassmorphism-135/glass-card-light.webp',
      '/themes/glassmorphism-135/glass-card-hover-light.webp',
      '/themes/glassmorphism-135/glass-card-dark.webp',
      '/themes/glassmorphism-135/glass-bar-light.webp',
      '/themes/glassmorphism-135/glass-sheet-light.webp',
      '/themes/glassmorphism-135/glass-control-light.webp',
      '/themes/glassmorphism-135/glass-well-light.webp',
      '/themes/glassmorphism-135/glass-brand-light.webp',
    ]) {
      const webpRes = await request.get(asset);
      expect(webpRes.status()).toBe(200);
      expect(webpRes.headers()['content-type']).toContain('image/webp');
    }
  });
});
