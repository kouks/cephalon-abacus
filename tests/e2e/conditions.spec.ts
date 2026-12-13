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
  await dialog.getByRole('tab', { name: 'Combat and effort' }).click();
  await expect(dialog.getByRole('region', { name: 'Effort' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('tab', { name: 'Buffs and debuffs' }).click();
  await dialog.getByRole('checkbox', { name: 'Roar', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(dialog.getByRole('group', { name: 'Roar' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(band.getByRole('button', { name: /^Buffs and debuffs/ })).toContainText('Roar');
});

test("the fields for your Warframe's stats pass axe, where an arcane reads them", async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Add arcane, Arcane, empty' }).click();
  await page
    .getByRole('dialog', { name: 'Arcanes for Felarx' })
    .getByRole('row', { name: /^Primary Overcharge/ })
    .click();
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Conditionals/ }).click();
  // It starts at what maxes its multishot (ABA-338).
  await expect(page.getByText('900 of 1,000 energy set: meets 90%')).toBeVisible();
  const fields = page.getByRole('group', { name: 'Primary Overcharge Your Warframe' });
  await fields.getByRole('textbox', { name: 'Max energy' }).fill('150');
  // Committed first: a lower max takes the energy down with it, which would reset the field as it's typed.
  await fields.getByRole('textbox', { name: 'Max energy' }).press('Enter');
  await fields.getByRole('textbox', { name: 'Energy', exact: true }).fill('100');
  await fields.getByRole('textbox', { name: 'Energy', exact: true }).press('Enter');
  await expect(page.getByText('100 of 150 energy set: under 90%')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});
