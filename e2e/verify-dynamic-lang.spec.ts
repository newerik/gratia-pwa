import { test, expect } from '@playwright/test';

test('verify dynamic language loading', async ({ page }) => {
  await page.goto('/settings');
  // Wait for the specific heading
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

  // Open Language dropdown
  await page.getByLabel('Language').click();

  // Select German
  await page.getByRole('option', { name: 'Deutsch' }).click();

  // Wait for translation to load and update UI
  await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Sprache' })).toBeVisible();
  await expect(page.getByText('Kopfzeilenfarbe')).toBeVisible();
  await expect(
    page.getByRole('group', { name: 'Kopfzeilenfarbe' }).getByRole('button', { name: 'Rot' })
  ).toBeVisible();
  await expect(page.getByText('App-Symbol')).toBeVisible();
  await expect(page.getByRole('listbox')).toBeHidden();

  // Take screenshot
  await page.screenshot({ path: 'e2e-screenshots/german_settings.png' });
});

test.describe('Hungarian device default', () => {
  test.use({ locale: 'hu-HU' });

  test('verify hungarian device default translations', async ({ page }) => {
    const localeRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/locales/')) {
        localeRequests.push(request.url());
      }
    });

    await page.goto('/settings');

    await expect(page.getByRole('heading', { name: 'Beállítások' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Nyelv' })).toContainText(
      'Eszköz alapértelmezése'
    );
    await expect(page.getByText('Fejléc színe')).toBeVisible();
    await expect(
      page.getByRole('group', { name: 'Fejléc színe' }).getByRole('button', { name: 'Piros' })
    ).toBeVisible();
    await expect(page.getByText('Alkalmazás ikon')).toBeVisible();
    expect(localeRequests.some((url) => url.includes('/locales/hu-HU/'))).toBe(false);

    // Switch to English, then back to Device default without reloading
    await page.getByRole('combobox', { name: 'Nyelv' }).click();
    await page.getByRole('option', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

    await page.evaluate(() => {
      (window as unknown as { __noReload?: boolean }).__noReload = true;
    });
    await page.getByRole('combobox', { name: 'Language' }).click();
    await page.getByRole('option', { name: 'Device default' }).click();

    await expect(page.getByRole('heading', { name: 'Beállítások' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Nyelv' })).toContainText(
      'Eszköz alapértelmezése'
    );
    const noReload = await page.evaluate(
      () => (window as unknown as { __noReload?: boolean }).__noReload
    );
    expect(noReload).toBe(true);
  });
});
