import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

/** The Warframe tab of the fight conditions, and its band. */
const openWarframe = async (page: Page) => {
  await page.goto('/build');
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Warframe/ }).focus();
  await page.keyboard.press('Enter');
  return { band, dialog: page.getByRole('dialog', { name: 'Fight conditions' }) };
};

test('an Archon Shard is found by colour and bonus, and picked by keyboard (ABA-555)', async ({
  page,
}) => {
  const { band, dialog } = await openWarframe(page);
  await dialog.getByRole('button', { name: /Shard 1$/ }).click();
  const search = page.getByRole('searchbox', { name: 'Find a shard' });
  await expect(search).toBeFocused();
  await page.keyboard.type('violet electricity');
  // React Aria moves to the first shard found a moment after None goes from the list.
  await expect(search).toHaveAttribute(
    'aria-activedescendant',
    /violet-shard-primary-electricity$/,
  );
  expect(await violationsOn(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: /^Tauforged Violet.*Shard 1$/ })).toBeVisible();
  await expect(dialog.getByText('Primary Electricity Damage', { exact: true })).toBeVisible();
  await expect(band.getByRole('button', { name: /1 shard/ })).toBeVisible();
});

for (const slot of ['Shard 1', 'Shard 5']) {
  test(`the shards' list stays on screen from ${slot} (ABA-555)`, async ({ page }) => {
    const { dialog } = await openWarframe(page);
    await dialog.getByRole('button', { name: new RegExp(`${slot}$`) }).click();
    const list = page.getByRole('listbox', { name: slot });
    await expect(list).toBeVisible();
    const box = await page.locator('[data-trigger="Select"]').boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect(box && viewport && box.x >= 0 && box.x + box.width <= viewport.width).toBe(true);
    expect(box && viewport && box.y >= 0 && box.y + box.height <= viewport.height).toBe(true);
  });
}
