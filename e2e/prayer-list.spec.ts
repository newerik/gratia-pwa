import { test, expect } from '@playwright/test';

test('verify prayer list and multiple lists functionality', async ({ page }) => {
  await page.goto('/prayer-list');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState('domcontentloaded');

  const listStrip = page.getByRole('group', { name: 'Prayer lists' });
  const generalPill = listStrip.getByRole('button', { name: /General/ });
  const archivedBtn = page.getByRole('button', { name: /Archived/ });

  // Add items via the + icon button
  const inputField = page.getByPlaceholder('Add a new prayer item...');
  await expect(inputField).toBeVisible({ timeout: 10000 });

  await inputField.fill('My First Prayer');
  await page.getByRole('button', { name: 'Add item' }).click();

  await inputField.fill('My Second Prayer');
  await page.getByRole('button', { name: 'Add item' }).click();

  await expect(generalPill).toContainText('2');
  await expect(page.getByText('My First Prayer')).toBeVisible();
  await expect(page.getByText('My Second Prayer')).toBeVisible();

  // Archive "My First Prayer"
  const activeRow = page
    .locator('.MuiPaper-root')
    .filter({ has: page.getByText('My First Prayer') });
  await activeRow.getByRole('checkbox', { name: 'Archive prayer' }).click();

  await expect(page.getByText('My First Prayer')).not.toBeVisible();
  await expect(page.getByText('Prayer archived')).toBeVisible();
  await expect(generalPill).toContainText('1');
  await expect(archivedBtn).toContainText('1');

  // Toggle Archived view
  await archivedBtn.click();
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

  // Exit archived view back to active prayers
  await archivedBtn.click();

  // Create a new "Family" list with Green color
  await listStrip.getByRole('button', { name: 'New list' }).click();
  await page.getByLabel('List name').fill('Family');
  await page.getByRole('button', { name: 'Green' }).click();
  await page.getByRole('button', { name: 'Create' }).click();

  const allPill = listStrip.getByRole('button', { name: /All/ });
  const familyPill = listStrip.getByRole('button', { name: /Family/ });
  await expect(allPill).toBeVisible();
  await expect(familyPill).toHaveAttribute('aria-pressed', 'true');

  // Switch to General and move "My Second Prayer" to Family
  await generalPill.click();
  const secondRow = page
    .locator('.MuiPaper-root')
    .filter({ has: page.getByText('My Second Prayer') });
  await secondRow.hover();
  await secondRow.getByRole('button', { name: 'Move to list' }).click();
  await page.getByRole('menuitem', { name: 'Family' }).click();

  await expect(page.getByText('Moved to Family')).toBeVisible();
  await expect(page.getByText('My Second Prayer')).not.toBeVisible();

  // Verify "All" view shows the prayer with its "Family" badge
  await allPill.click();
  await expect(page.getByText('My Second Prayer')).toBeVisible();
  await expect(
    page.locator('.MuiPaper-root').filter({ has: page.getByText('My Second Prayer') })
  ).toContainText('Family');

  // Switch to Family, delete the list, verify fallback, then undo
  await familyPill.click();
  await expect(page.getByText('My Second Prayer')).toBeVisible();

  await page.getByRole('button', { name: 'List options' }).click();
  await page.getByRole('menuitem', { name: 'Delete list' }).click();

  await expect(page.getByText('List deleted')).toBeVisible();
  await expect(familyPill).toHaveCount(0);
  await expect(page.getByText('My Second Prayer')).toBeVisible();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(familyPill).toBeVisible();
  await expect(page.getByText('My Second Prayer')).toBeVisible();
});
