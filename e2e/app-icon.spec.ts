import { test, expect } from '@playwright/test';

test('select theme color and persist header color, favicon, and About page icon', async ({
  page,
}) => {
  await page.goto('/');

  const favicon = page.locator('link[rel="icon"]');
  await expect(favicon).toHaveAttribute('href', /\/icons\/icon-violet\.svg$/);

  await page.goto('/settings');

  await expect(page.getByRole('group', { name: 'App Icon' })).toHaveCount(0);

  const themeColorGroup = page.getByRole('group', { name: 'Theme Color' });
  await expect(themeColorGroup.getByRole('button', { name: 'Violet' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await themeColorGroup.getByRole('button', { name: 'Blue' }).click();

  await expect(themeColorGroup.getByRole('button', { name: 'Blue' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(page.locator('header')).toHaveCSS('background-color', 'rgb(33, 150, 243)');
  await expect(favicon).toHaveAttribute('href', /\/icons\/icon-blue\.svg$/);

  await page.reload();

  await expect(
    page.getByRole('group', { name: 'Theme Color' }).getByRole('button', { name: 'Blue' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(favicon).toHaveAttribute('href', /\/icons\/icon-blue\.svg$/);

  await page.goto('/about');

  const aboutIcon = page.locator('main img').first();
  await expect(aboutIcon).toHaveAttribute('src', /\/icons\/icon-blue\.svg$/);
});
