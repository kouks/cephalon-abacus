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

test('the build screen shows the default build’s results, and runs again on a new seed', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cephalon Abacus');
  await expect(page.getByText('Burst DPS', { exact: true })).toBeVisible();
  const runs = page.getByRole('progressbar', { name: 'Monte Carlo runs' });
  await expect(runs).toHaveAttribute('aria-valuenow', '200', RUNS_DONE);
  const seed = page.getByRole('textbox', { name: 'Seed' });
  await seed.fill('7');
  await seed.press('Enter');
  await expect(runs).toHaveAttribute('aria-valuenow', '200', RUNS_DONE);
  await page.getByRole('radio', { name: 'Expected value' }).click();
  await expect(page.getByText('Expected value runs the fight once')).toBeVisible();
});

test('a mod is equipped by keyboard alone, and the build runs again with it', async ({ page }) => {
  await page.goto('/');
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

test('axe finds nothing on the build screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('progressbar', { name: 'Monte Carlo runs' })).toHaveAttribute(
    'aria-valuenow',
    '200',
    RUNS_DONE,
  );
  expect(await violationsOn(page)).toEqual([]);
});

test('the debug page is at /debug, and axe finds nothing on it', async ({ page }) => {
  await page.goto('/debug');
  await expect(page.getByText('Scenario, as JSON')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});
