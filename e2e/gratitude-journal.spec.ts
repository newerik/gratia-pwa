import { test, expect } from '@playwright/test';

test('gratitude journal sliding inspiration, date navigation, timeline, and answered prayers', async ({
  page,
}) => {
  test.slow();
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState('domcontentloaded');

  // 1. Empty day shows sliding inspiration popup without Use prompt or Mood
  await expect(page.getByText('Need inspiration?')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: 'Use prompt' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Mood' })).toHaveCount(0);
  await expect(page.getByText('A small moment today that made you smile')).toBeVisible();
  await expect(page.getByText('Someone who encouraged or helped you recently')).toBeVisible({
    timeout: 8000,
  });

  // 2. Click main CTA to open editor, save entry, click Done, verify persistence after reload
  await page.getByRole('button', { name: 'What are you grateful for today?' }).click();

  const editor = page.locator('.rsw-ce');
  await expect(editor).toBeVisible();
  await editor.click();
  await editor.pressSequentially('Grateful for quiet morning coffee');
  await expect(page.getByText('Saved')).toBeVisible();

  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Grateful for quiet morning coffee')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Grateful for quiet morning coffee')).toBeVisible({ timeout: 15000 });

  // 3. Date navigation: Previous day shows Today button, clicking Today returns
  await page.getByRole('button', { name: 'Previous day' }).last().click();
  const todayBtn = page.getByRole('button', { name: 'Today', exact: true });
  await expect(todayBtn).toBeVisible();
  await todayBtn.click();
  await expect(page.getByText('Grateful for quiet morning coffee')).toBeVisible();

  // 4. Timeline & search view
  await page.getByRole('button', { name: 'Timeline' }).click();
  await expect(page.getByText('Grateful for quiet morning coffee')).toBeVisible();

  const searchInput = page.getByPlaceholder('Search journal entries...');
  await searchInput.fill('nonexistent-phrase-xyz');
  await expect(page.getByText('No entries match your search.')).toBeVisible();

  await searchInput.fill('morning coffee');
  await page.getByText('Grateful for quiet morning coffee').click();
  await expect(page.getByRole('button', { name: 'Calendar', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  // 5. Older entry does not show removed JournalSidebarExtras memory card
  await page.evaluate(() => {
    localStorage.setItem('gratia_entries_2025-05-10', '<p>Walked through the park in spring</p>');
  });
  await page.reload();
  await expect(page.getByText('Grateful for quiet morning coffee')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('A grateful memory')).toHaveCount(0);

  // 6. Archive a prayer -> journal shows answered prayer banner -> Add to journal
  await page.goto('/prayer-list');
  await expect(page.getByPlaceholder('Add a new prayer item...')).toBeVisible({ timeout: 15000 });
  await page.getByPlaceholder('Add a new prayer item...').fill('Safe flight for Anna');
  await page.getByRole('button', { name: 'Add item' }).click();
  const prayerRow = page
    .locator('.MuiPaper-root')
    .filter({ has: page.getByText('Safe flight for Anna') });
  await prayerRow.getByRole('checkbox', { name: 'Archive prayer' }).click();

  await page.goto('/');
  await expect(page.getByText('1 prayer archived on this day')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Add to journal' }).click();
  await expect(page.getByText('Safe flight for Anna')).toBeVisible();
});
