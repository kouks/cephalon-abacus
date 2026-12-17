import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('the fight conditions open at a tab, and axe finds nothing on any of them', async ({
  page,
}) => {
  await page.goto('/build');
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Conditionals/ }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Fight conditions' });
  await expect(dialog.getByRole('tab', { name: 'Conditionals' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('tab', { name: 'Warframe' }).click();
  await expect(dialog.getByRole('region', { name: 'Stats' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('tab', { name: 'Combat and effort' }).click();
  await expect(dialog.getByRole('region', { name: 'Effort' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('tab', { name: 'Buffs and debuffs' }).click();
  await dialog.getByRole('checkbox', { name: /^Roar \+/ }).focus();
  await page.keyboard.press('Space');
  await expect(dialog.getByRole('group', { name: 'Roar', exact: true })).toBeVisible();
  await dialog.getByRole('checkbox', { name: /^Resupply / }).focus();
  await page.keyboard.press('Space');
  const resupply = dialog.getByRole('group', { name: 'Resupply', exact: true });
  await expect(resupply.getByRole('button', { name: /Element$/ })).toContainText('Viral');
  await expect(resupply.getByRole('switch', { name: 'Reload using Resupply' })).toBeChecked();
  expect(await violationsOn(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(band.getByRole('button', { name: /^Buffs and debuffs/ })).toContainText('Roar');
});

test('a line of the band lists its tab in full on hover, and a click still opens the dialog there', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A phone has no hover: a tap opens the dialog.');
  await page.goto('/build');
  // React Aria shows a tooltip on hover once the mouse has moved over the page, as a hand's does.
  await page.mouse.move(0, 0);
  const line = page
    .getByRole('region', { name: 'Fight conditions' })
    .getByRole('button', { name: /^Combat and effort/ });
  await line.hover();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip.getByRole('listitem')).toHaveText(['Not aiming', 'Body shots at 10 m']);
  expect(await violationsOn(page)).toEqual([]);
  await line.click();
  const dialog = page.getByRole('dialog', { name: 'Fight conditions' });
  await expect(dialog.getByRole('tab', { name: 'Combat and effort' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('the Warframe tab has the stats an arcane reads, and its row in Conditionals its switch alone', async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Add arcane, Arcane, empty' }).click();
  await page
    .getByRole('dialog', { name: 'Arcanes for Felarx' })
    .getByRole('row', { name: /^Primary Overcharge/ })
    .click();
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Warframe/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Fight conditions' });
  // It starts at what maxes its multishot (ABA-338), the Warframe at its max energy (ABA-356).
  const energy = dialog.getByRole('textbox', { name: 'Energy', exact: true });
  await expect(energy).toHaveValue('1,000');
  await energy.fill('150');
  await energy.press('Enter');
  await expect(energy).toHaveValue('150');
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('tab', { name: 'Conditionals' }).click();
  await expect(dialog.getByRole('switch', { name: /^Primary Overcharge/ })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Energy', exact: true })).toHaveCount(0);
});

test('an on-cast arcane brings Casts to Conditionals, and the band names the rate set', async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Add arcane, Arcane, empty' }).click();
  await page
    .getByRole('dialog', { name: 'Arcanes for Felarx' })
    .getByRole('row', { name: /^Fractalized Reset/ })
    .click();
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Conditionals/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Fight conditions' });
  const casts = dialog.getByRole('textbox', { name: 'Casts (a second)' });
  await casts.fill('0.2');
  await casts.press('Enter');
  await expect(casts).toHaveValue('0.2');
  expect(await violationsOn(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(band.getByRole('button', { name: /^Conditionals/ })).toContainText('0.2 casts/s');
});

test('reloading by casting Resupply marks its casts over the sample run, and axe finds nothing', async ({
  page,
}) => {
  await page.goto('/build');
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Buffs and debuffs/ }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Fight conditions' });
  await dialog.getByRole('checkbox', { name: /^Resupply / }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  const sample = page.getByRole('region', { name: /^Run \d+$/ });
  // 200 Monte Carlo runs take several seconds in the Worker on a slow CI runner.
  await expect(sample.locator('[title^="Resupply cast at"]').first()).toBeAttached({
    timeout: 30_000,
  });
  await expect(sample.locator('[title^="Reload at"]')).toHaveCount(0);
  expect(await violationsOn(page)).toEqual([]);
});

test('an Archon Shard goes in a slot on the Warframe tab, its crystal and bonus under it (ABA-230)', async ({
  page,
}) => {
  await page.goto('/build');
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Warframe/ }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Fight conditions' });
  await dialog.getByRole('button', { name: /Shard 1$/ }).click();
  await page.getByRole('option', { name: 'Tauforged Violet: Primary Electricity Damage' }).click();
  await expect(dialog.getByText('Primary Electricity Damage', { exact: true })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await expect(band.getByRole('button', { name: /1 shard/ })).toBeVisible();
});
