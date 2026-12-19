import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Monte Carlo runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

// It waits for a battle group's fights.
test.describe.configure({ timeout: 90_000 });

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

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

/** Opens the target dialog on a battle group, by its keys: a radio itself is hidden under its row. */
const pickGroup = async (page: Page) => {
  await page.getByRole('button', { name: 'Change target' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change target' });
  await dialog.getByRole('radio', { name: /^Clem/ }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('radio', { name: /^Battle group/ })).toBeChecked();
  return dialog;
};

test('a battle group is refused until it adds up, and axe finds nothing on it', async ({
  page,
}) => {
  await page.goto('/build');
  const dialog = await pickGroup(page);
  await expect(dialog.getByRole('img', { name: /^18 enemies from above/ })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  const butchers = dialog.getByRole('textbox', { name: 'Share of Kuva Butcher' });
  await butchers.fill('5');
  await butchers.press('Enter');
  await expect(dialog.getByText('Shares add up to 80%, not 100%')).toBeVisible();
  const use = dialog.getByRole('button', { name: 'Use this target' });
  await expect(use).toBeDisabled();
  expect(await violationsOn(page)).toEqual([]);
  await butchers.fill('25');
  await butchers.press('Enter');
  await use.click();
  await expect(dialog).toBeHidden();
});

/** Opens one of the run's views, which shows this, and axe finds nothing on it. */
const scanTab = async (page: Page, name: string | RegExp, shows: Locator) => {
  await page.getByRole('tab', { name }).click();
  await expect(shows).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
};

test('a battle group is fought, its time to clear shown, and its link opens it again', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/build');
  const runs = page.getByRole('progressbar', { name: 'Monte Carlo runs' });
  await expect(runs).toHaveAttribute('aria-valuenow', '200', RUNS_DONE);
  const dialog = await pickGroup(page);
  // So low that the gun kills some, for their marks.
  await dialog.getByRole('textbox', { name: 'Level' }).fill('1');
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', { name: 'Use this target' }).click();
  const target = '18 enemies · Hallway · level 1';
  await expect(page.getByText(target, { exact: true })).toBeVisible();
  // A fight is in, so the new one waits for Run (ABA-300).
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(runs).toHaveAttribute('aria-valuenow', '20', RUNS_DONE);
  const results = page.getByRole('region', { name: 'Target and run' });
  await expect(results.getByText('Time to clear')).toBeVisible();
  await expect(results.getByText(/^\d+ of 18 killed$/)).toBeVisible();
  await expect(page.getByRole('table', { name: 'Kills by kind' })).toBeVisible();
  await page.getByRole('radio', { name: 'Target and splash' }).click();
  await page.getByRole('slider', { name: 'Kills' }).focus();
  expect(await violationsOn(page)).toEqual([]);
  await scanTab(page, /^Timeline/, page.getByRole('img', { name: /^Lancer 1: / }));
  const events = page.getByRole('table', { name: 'Events in the window' });
  await scanTab(page, /^Events/, events.getByRole('row', { name: /New target/ }).first());
  const lancer = page.getByRole('row', { name: 'Kuva Lancer 1', exact: true });
  await scanTab(page, 'Enemies 18', lancer);
  await lancer.click();
  await expect(page.getByText('Picked', { exact: true })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Link copied')).toBeVisible();
  // The e2e project has no DOM types: the page reads its clipboard by the expression's text.
  await page.goto(String(await page.evaluate('navigator.clipboard.readText()')));
  await expect(page).toHaveURL(/\/build$/);
  await expect(page.getByText(target, { exact: true })).toBeVisible();
});
