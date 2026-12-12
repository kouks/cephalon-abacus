import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** 200 Monte Carlo runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

// A test may wait for two fights.
test.describe.configure({ timeout: 90_000 });

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('the build screen shows the default build’s results, and a new seed runs on Run', async ({
  page,
}) => {
  await page.goto('/build');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cephalon Abacus');
  await expect(page.getByText('Burst DPS', { exact: true })).toBeVisible();
  const runs = page.getByRole('progressbar', { name: 'Monte Carlo runs' });
  await expect(runs).toHaveAttribute('aria-valuenow', '200', RUNS_DONE);
  const seed = page.getByRole('textbox', { name: 'Seed' });
  await seed.fill('7');
  await seed.press('Enter');
  // Monte Carlo waits for Run once a fight is in (ABA-300).
  await expect(page.getByText('Out of date: press Run')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(runs).toHaveAttribute('aria-valuenow', '200', RUNS_DONE);
  await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible();
  await page.getByRole('radio', { name: 'Expected value' }).click();
  await expect(page.getByText('Expected value runs the fight once')).toBeVisible();
});

test('a mod is equipped by keyboard alone, and the build runs again with it', async ({ page }) => {
  await page.goto('/build');
  // The picker starts folded; its button opens it.
  await page.getByRole('button', { name: 'Show mods' }).focus();
  await page.keyboard.press('Enter');
  const search = page.getByRole('searchbox', { name: 'Search mods' });
  await search.focus();
  await page.keyboard.type('primed point blank');
  // Past the polarity, the kind of mod and the sort, into the list, where Enter picks the first.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const slot = page.getByRole('button', { name: 'Slot 1: Primed Point Blank, rank 10' });
  await expect(slot).toBeVisible();
  // The slot's button lies over its card, which shows the gain.
  await expect(slot.locator('..')).toContainText(/Burst DPS\+\d/);
});

test('a target is picked by keyboard alone, and axe finds nothing on its dialog', async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Change target' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Change target' });
  await expect(dialog.getByRole('radio', { name: /^Clem/ })).toBeChecked();
  expect(await violationsOn(page)).toEqual([]);
  // Past the close button to Clem, picked; down to One enemy; right to the factions' search.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.type('grineer');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  // Right to the enemies' search.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.type('arid lancer');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  // Tab through the enemy's setup to Use this target.
  const focused = dialog.locator(':focus');
  for (let tabs = 0; tabs < 40 && (await focused.textContent()) !== 'Use this target'; tabs++) {
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Arid Lancer · level 1', { exact: true })).toBeVisible();
});

test('axe finds nothing on the build screen', async ({ page }) => {
  await page.goto('/build');
  const runs = page.getByRole('progressbar', { name: 'Monte Carlo runs' });
  await expect(runs).toHaveAttribute('aria-valuenow', '200', RUNS_DONE);
  await expect(page.getByRole('heading', { name: '200 runs' })).toBeVisible();
  const sample = page.getByRole('region', { name: /^Run \d+$/ });
  await expect(sample.getByRole('heading', { name: 'Damage' })).toBeVisible(RUNS_DONE);
  expect(await violationsOn(page)).toEqual([]);
});

test('the sample run’s graphs are laid out by keyboard, and stay so after a reload', async ({
  page,
}) => {
  await page.goto('/build');
  const sample = page.getByRole('region', { name: /^Run \d+$/ });
  await expect(sample.getByRole('heading', { name: 'Damage' })).toBeVisible(RUNS_DONE);
  const healthInDamage = sample
    .getByRole('list', { name: 'Damage in the window' })
    .getByText('Health', { exact: true });
  await expect(healthInDamage).toBeVisible();
  await sample.getByRole('button', { name: 'Damage by type', pressed: false }).focus();
  await page.keyboard.press('Enter');
  await expect(sample.getByRole('heading', { name: 'Damage by type' })).toBeVisible();
  await sample.getByRole('button', { name: 'Actions for Damage', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.getByRole('menuitemcheckbox', { name: 'Health' }).focus();
  await page.keyboard.press('Enter');
  await expect(healthInDamage).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await sample.getByRole('slider', { name: /^Start/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(sample.getByRole('button', { name: /^0\.1 to [\d.]+ s/ })).toBeVisible();
  await expect(sample.getByRole('button', { name: 'Whole run', exact: true })).toBeVisible();
  await page.reload();
  await expect(sample.getByRole('heading', { name: 'Damage by type' })).toBeVisible(RUNS_DONE);
  await expect(healthInDamage).toHaveCount(0);
});

test('the debug page is at /debug, and axe finds nothing on it', async ({ page }) => {
  await page.goto('/debug');
  await expect(page.getByText('Scenario, as JSON')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});

test('a status added in the target dialog closes its list, and the dialog stays usable', async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Change target' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change target' });
  await dialog.getByRole('button', { name: /Add a status/ }).click();
  await page.getByRole('option', { name: 'Bleed' }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Use this target' }).click();
  await expect(dialog).toBeHidden();
});
