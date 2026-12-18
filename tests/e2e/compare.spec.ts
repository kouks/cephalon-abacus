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

/** A second build, of the Braton, from its dialog (ABA-488). */
const addBraton = async (page: Page) => {
  await page.getByRole('button', { name: 'Build', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add build' });
  await dialog.getByRole('combobox', { name: 'Weapon' }).fill('braton');
  // Picked by key, as a phone's tray covers the list: once it is filtered, the Braton is first.
  await expect(page.getByRole('option', { name: 'Braton', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', { name: 'Add build' }).click();
};

/** A comparison of the two builds, from its dialog (ABA-486), scanned as it is open. */
const addComparison = async (page: Page) => {
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  const picks = page.getByRole('dialog', { name: 'Add comparison' });
  // Every build ticked as it opens.
  await expect(picks.getByRole('checkbox', { name: 'B · Braton' })).toBeChecked();
  expect(await violationsOn(page)).toEqual([]);
  await picks.getByRole('button', { name: 'Compare' }).click();
};

test('compares two builds side by side, and opens one from its head (ABA-108)', async ({
  page,
}) => {
  await page.goto('/build');
  // The weapons come with the library, which the first numbers need: a pick before it is lost.
  await expect(page.getByText('DoT DPS').first()).toBeVisible();
  await addBraton(page);
  await addComparison(page);
  await expect(page).toHaveTitle('A · Compare · Felarx vs Braton – Cephalon Abacus');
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
  // Its builds change from its tab's menu (ABA-486), the dialog it was added by.
  await page.getByRole('button', { name: 'Actions for A · Compare · Felarx vs Braton' }).click();
  await page.getByRole('menuitem', { name: 'Change builds' }).click();
  const change = page.getByRole('dialog', { name: 'Change builds' });
  await expect(change.getByRole('checkbox', { name: 'B · Braton' })).toBeChecked();
  await page.keyboard.press('Escape');
  await sheet.getByRole('button', { name: 'Open B · Braton' }).click();
  await expect(page).toHaveTitle('Braton – Cephalon Abacus');
});

test('keeps each tab’s target its own, a comparison’s too (ABA-585)', async ({ page }) => {
  await page.goto('/build');
  await expect(page.getByText('DoT DPS').first()).toBeVisible();
  await addBraton(page);
  const steelPath = page.getByRole('checkbox', { name: 'Steel Path' });
  // Its input is hidden, as React Aria draws its own: a key, as the conditions spec does.
  const toggle = async () => {
    await steelPath.focus();
    await page.keyboard.press('Space');
  };
  await toggle();
  await expect(steelPath).not.toBeChecked();
  await page.getByRole('button', { name: 'A · Felarx', exact: true }).click();
  await expect(steelPath).toBeChecked();
  // A comparison added on the Braton's tab starts with its target, then changes its own alone.
  await page.getByRole('button', { name: 'B · Braton', exact: true }).click();
  await addComparison(page);
  await expect(steelPath).not.toBeChecked();
  await toggle();
  await expect(steelPath).toBeChecked();
  await page.getByRole('button', { name: 'B · Braton', exact: true }).click();
  await expect(steelPath).not.toBeChecked();
});
