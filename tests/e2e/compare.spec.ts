import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Two builds' 200 Monte Carlo runs each, in the Worker, on a slow CI runner. */
const RUNS_DONE = { timeout: 60_000 };

test.describe.configure({ timeout: 120_000 });

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('compares two builds side by side, and opens one from its head (ABA-108)', async ({
  page,
}) => {
  await page.goto('/build');
  // The weapons come with the library, which the first numbers need: a pick before it is lost.
  await expect(page.getByText('Burst DPS').first()).toBeVisible();
  await page.getByRole('button', { name: 'Build', exact: true }).click();
  await page.getByRole('combobox', { name: 'Weapon' }).fill('braton');
  // Picked by key, as a phone's tray covers the list: once it is filtered, the Braton is first.
  await expect(page.getByRole('option', { name: 'Braton', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Compare 2' }).click();
  await expect(page).toHaveTitle('Compare – Cephalon Abacus');
  const sheet = page.getByRole('table', { name: 'Builds compared' });
  await expect(sheet.getByRole('button', { name: 'Open B · Braton' })).toBeVisible();
  // Both builds' runs, counted together.
  const runs = page.getByRole('progressbar', { name: 'Monte Carlo runs' });
  await expect(runs).toHaveAttribute('aria-valuenow', '400', RUNS_DONE);
  await expect(
    sheet.getByRole('img', { name: /^The enemy’s health over each build’s median run: A / }),
  ).toBeVisible(RUNS_DONE);
  await expect(sheet.getByRole('img', { name: /^Time to kill over 200 runs\. A: / })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  // The switch's input is hidden, as React Aria draws its own: a key, as the conditions spec does.
  await sheet.getByRole('switch', { name: 'Only what differs' }).focus();
  await page.keyboard.press('Space');
  await expect(sheet.getByRole('rowheader', { name: 'Warframe' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Builds' }).click();
  // Two builds compared are the fewest: neither can leave.
  await expect(page.getByRole('menuitemcheckbox', { name: 'A · Felarx' })).toBeDisabled();
  expect(await violationsOn(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await sheet.getByRole('button', { name: 'Open B · Braton' }).click();
  await expect(page).toHaveTitle('Braton – Cephalon Abacus');
});
