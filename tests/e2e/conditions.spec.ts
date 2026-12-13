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
