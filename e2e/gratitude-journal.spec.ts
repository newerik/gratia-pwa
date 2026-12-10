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
  await expect(page).toHaveURL(/[?&]edit=1/);
  await editor.click();
  await editor.pressSequentially('Grateful for quiet morning coffee');
  await expect(page.getByText('Saved')).toBeVisible();

  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page).not.toHaveURL(/[?&]edit=1/);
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

test('icon-only edit button, back navigation saves edits, long-press copies, and timeline keeps line breaks', async ({
  page,
}) => {
  test.slow();

  await page.addInitScript(() => {
    const win = window as Window & { __copiedText?: string };
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          win.__copiedText = text;
        },
      },
    });
  });

  const todayKey = await page.evaluate(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `gratia_entries_${yyyy}-${mm}-${dd}`;
  });

  await page.goto('/');
  await page.evaluate((key) => {
    localStorage.clear();
    localStorage.setItem(
      key,
      '<p>First gratitude line</p><ul><li>Item one</li><li>Item two</li></ul>'
    );
  }, todayKey);
  await page.reload();
  await expect(page.getByText('First gratitude line')).toBeVisible({ timeout: 15000 });

  // 1. Icon-only Edit button has no visible label text and sits at the upper-right of the reading area
  const editButton = page.getByRole('button', { name: 'Edit', exact: true });
  await expect(editButton).toBeVisible();
  expect((await editButton.textContent())?.trim()).toBe('');

  const textContainer = page.getByText('First gratitude line');
  const editBox = await editButton.boundingBox();
  const textBox = await textContainer.boundingBox();
  expect(editBox).not.toBeNull();
  expect(textBox).not.toBeNull();
  expect(editBox!.x).toBeGreaterThan(textBox!.x);

  // 2. Long press on written gratitude copies the day's list without opening the editor
  const pressX = textBox!.x + textBox!.width / 2;
  const pressY = textBox!.y + textBox!.height / 2;
  await page.mouse.move(pressX, pressY);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();

  await expect(page.getByText('Copied to clipboard')).toBeVisible();
  await expect(page.locator('.rsw-ce')).toHaveCount(0);
  await expect(page).not.toHaveURL(/[?&]edit=1/);

  const copiedText = await page.evaluate(
    () => (window as Window & { __copiedText?: string }).__copiedText
  );
  expect(copiedText).toBe('First gratitude line\n• Item one\n• Item two');

  // 3. Normal tap on text opens the editor, and browser Back returns to Calendar & saves changes
  await textContainer.click();
  const editor = page.locator('.rsw-ce');
  await expect(editor).toBeVisible();
  await expect(page).toHaveURL(/[?&]edit=1/);

  // Simulate an uncommitted DOM mutation before pressing Back (e.g. Android back before blur)
  await editor.evaluate((el) => {
    const p = document.createElement('p');
    p.textContent = 'Third gratitude line';
    el.appendChild(p);
  });

  await page.goBack();
  await expect(page.locator('.rsw-ce')).toHaveCount(0);
  await expect(page).not.toHaveURL(/[?&]edit=1/);
  await expect(page.getByText('Third gratitude line')).toBeVisible();

  const storedAfterBack = await page.evaluate((key) => localStorage.getItem(key), todayKey);
  expect(storedAfterBack).toContain('Third gratitude line');

  // 4. Icon-only Edit button also opens the editor and Done closes it cleanly
  await editButton.click();
  await expect(editor).toBeVisible();
  await expect(page).toHaveURL(/[?&]edit=1/);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(editor).toHaveCount(0);
  await expect(page).not.toHaveURL(/[?&]edit=1/);

  // 5. Timeline preserves line breaks and list formatting
  await page.getByRole('button', { name: 'Timeline' }).click();
  const line1 = page.getByText('First gratitude line');
  const item1 = page.locator('li', { hasText: 'Item one' });
  const item2 = page.locator('li', { hasText: 'Item two' });
  await expect(line1).toBeVisible();
  await expect(item1).toBeVisible();
  await expect(item2).toBeVisible();

  const box1 = await line1.boundingBox();
  const box2 = await item1.boundingBox();
  const box3 = await item2.boundingBox();
  expect(box1).not.toBeNull();
  expect(box2).not.toBeNull();
  expect(box3).not.toBeNull();
  expect(box2!.y).toBeGreaterThan(box1!.y);
  expect(box3!.y).toBeGreaterThan(box2!.y);
});
