import { test, expect } from '@playwright/test';

test('select and persist app icon across favicon and About page', async ({ page }) => {
  await page.goto('/');

  const favicon = page.locator('link[rel="icon"]');
  await expect(favicon).toHaveAttribute('href', /\/icons\/icon-violet\.svg$/);

  await page.goto('/settings');

  const appIconGroup = page.getByRole('group', { name: 'App Icon' });
  await expect(appIconGroup.getByRole('button', { name: 'Violet' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await appIconGroup.getByRole('button', { name: 'Blue' }).click();

  await expect(appIconGroup.getByRole('button', { name: 'Blue' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(favicon).toHaveAttribute('href', /\/icons\/icon-blue\.svg$/);

  await page.reload();

  await expect(
    page.getByRole('group', { name: 'App Icon' }).getByRole('button', { name: 'Blue' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(favicon).toHaveAttribute('href', /\/icons\/icon-blue\.svg$/);

  await page.goto('/about');

  const aboutIcon = page.locator('main img').first();
  await expect(aboutIcon).toHaveAttribute('src', /\/icons\/icon-blue\.svg$/);
});
