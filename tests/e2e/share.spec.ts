import { expect, type Page, test } from '@playwright/test';

/** A DPS label: the headline's, and the runs section's of its own. */
const dpsLabel = (page: Page) => page.locator('dt', { hasText: /^DPS$/ });

/** The DPS headline's value. */
const dpsOn = (page: Page) =>
  page
    .getByRole('region', { name: 'Target and run' })
    .locator('dt', { hasText: /^DPS$/ })
    .locator('xpath=following-sibling::dd[1]');

const NOTHING_KEPT = { cookies: [], origins: [] };

/** 200 Monte Carlo runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

// It waits for a Monte Carlo fight, then an expected one.
test.describe.configure({ timeout: 90_000 });

test('a shared link opens the same builds and results in a fresh browser', async ({
  browser,
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/build');
  await page.getByRole('button', { name: 'Actions for A · Felarx' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Label' }).fill('Viral');
  await page.getByRole('button', { name: 'Rename' }).click();
  // The Monte Carlo fight first, so the band is Updating from the switch until its own fight is in.
  const runs = page.getByRole('progressbar', { name: 'Monte Carlo runs' });
  await expect(runs).toHaveAttribute('aria-valuenow', '200', RUNS_DONE);
  await page.getByRole('radio', { name: 'Expected value' }).click();
  const updating = page.locator('[aria-busy="true"]', { has: dpsLabel(page) });
  await expect(updating).not.toHaveCount(0);
  await expect(updating).toHaveCount(0);
  await expect(dpsOn(page)).toHaveText(/\d/);
  const dps = await dpsOn(page).textContent();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Link copied')).toBeVisible();
  // The e2e project has no DOM types: the page reads its clipboard by the expression's text.
  const link = String(await page.evaluate('navigator.clipboard.readText()'));
  expect(link).toMatch(/\/share#3\.[\w-]+$/);

  // It keeps nothing, the answer to the tutorial's offer neither.
  const fresh = await (await browser.newContext({ storageState: NOTHING_KEPT })).newPage();
  await fresh.goto(link);
  await expect(fresh).toHaveURL(/\/build$/);
  await expect(
    fresh.getByRole('button', { name: 'A · Felarx · Viral', exact: true }),
  ).toBeVisible();
  await expect(fresh.getByRole('radio', { name: 'Expected value' })).toBeChecked();
  await expect(dpsOn(fresh)).toHaveText(dps ?? 'no DPS read');
  // Who came for someone's build isn't offered the tutorial (ABA-627).
  await expect(fresh.getByRole('dialog', { name: 'Tutorial' })).toBeHidden();
});
