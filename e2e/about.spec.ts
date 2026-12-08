import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const { version } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf-8')
) as { version: string };

test('navigate to About page and verify content', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'About' }).click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole('heading', { level: 1, name: 'About' })).toBeVisible();
  await expect(page.getByText(`Version ${version}`)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Features' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Credits & Licenses' })).toBeVisible();

  const githubLink = page.getByRole('link', { name: 'View source code on GitHub' });
  await expect(githubLink).toBeVisible();
  await expect(githubLink).toHaveAttribute('rel', 'noopener noreferrer');

  const licenseLink = page.getByRole('link', { name: 'CC BY-SA 4.0' });
  await expect(licenseLink).toBeVisible();
  await expect(licenseLink).toHaveAttribute('rel', 'noopener noreferrer');
});

test.describe('Hungarian About page', () => {
  test.use({ locale: 'hu-HU' });

  test('verify localized About page content', async ({ page }) => {
    await page.goto('/about');

    await expect(page.getByRole('heading', { level: 1, name: 'Névjegy' })).toBeVisible();
    await expect(page.getByText(`Verzió: ${version}`)).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Funkciók' })).toBeVisible();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Készítők és licencek' })
    ).toBeVisible();
  });
});
