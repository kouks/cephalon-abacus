import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('a status added in the target dialog closes its list, and what Magnetize assumes shows', async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Change target' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change target' });
  await dialog.getByRole('button', { name: /Add a status/ }).click();
  await page.getByRole('option', { name: 'Status Chance Vulnerability' }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Use this target' }).click();
  await expect(dialog).toBeHidden();
  // Magnetize reads the open rule of a bullet shot into its field from outside (ABA-287, T-129).
  await page
    .getByRole('region', { name: 'Fight conditions' })
    .getByRole('button', { name: /^Buffs and debuffs/ })
    .click();
  const conditions = page.getByRole('dialog', { name: 'Fight conditions' });
  await conditions.getByRole('checkbox', { name: /^Magnetize / }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  await expect(conditions).toBeHidden();
  await page.getByRole('button', { name: 'Show 1 assumed' }).click();
  const notices = page.getByRole('dialog', { name: 'Left out of the numbers' });
  await expect(notices.getByText('Open until T-129').first()).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await notices.getByRole('button', { name: /^All \d+ assumptions$/ }).click();
  await expect(notices.getByRole('link', { name: 'T-81' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});
