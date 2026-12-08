import { test, expect } from '@playwright/test';

test('verify prayer list functionality', async ({ page }) => {
  await page.goto('/prayer-list');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState('domcontentloaded');

  const activeTab = page.getByRole('tab', { name: /Active/ });
  const archivedTab = page.getByRole('tab', { name: /Archived/ });

  // Add items via the + icon button
  const inputField = page.getByPlaceholder('Add a new prayer item...');
  await expect(inputField).toBeVisible({ timeout: 10000 });

  await inputField.fill('My First Prayer');
  await page.getByRole('button', { name: 'Add item' }).click();

  await inputField.fill('My Second Prayer');
  await page.getByRole('button', { name: 'Add item' }).click();

  await expect(activeTab).toContainText('2');
  await expect(page.getByText('My First Prayer')).toBeVisible();
  await expect(page.getByText('My Second Prayer')).toBeVisible();

  // Archive "My First Prayer"
  const activeRow = page
    .locator('.MuiPaper-root')
    .filter({ has: page.getByText('My First Prayer') });
  await activeRow.getByRole('checkbox', { name: 'Archive prayer' }).click();

  await expect(page.getByText('My First Prayer')).not.toBeVisible();
  await expect(page.getByText('Prayer archived')).toBeVisible();
  await expect(activeTab).toContainText('1');
  await expect(archivedTab).toContainText('1');

  // Switch to Archived tab
  await archivedTab.click();
  await expect(page.getByText('My First Prayer')).toBeVisible();

  // Delete "My First Prayer" and undo via snackbar
  const archivedRow = page
    .locator('.MuiPaper-root')
    .filter({ has: page.getByText('My First Prayer') });
  await archivedRow.hover();
  await archivedRow.getByRole('button', { name: 'Delete' }).click();

  await expect(page.getByText('My First Prayer')).not.toBeVisible();
  await expect(page.getByText('Prayer deleted')).toBeVisible();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('My First Prayer')).toBeVisible();
});
