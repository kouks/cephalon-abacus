import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('the build screen shows the default build’s results, and runs again on a new seed', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cephalon Abacus');
  await expect(page.getByText('Burst DPS')).toBeVisible();
  const runs = page.getByRole('progressbar', { name: 'Monte Carlo runs' });
  await expect(runs).toHaveAttribute('aria-valuenow', '200');
  const seed = page.getByRole('textbox', { name: 'Seed' });
  await seed.fill('7');
  await seed.press('Enter');
  await expect(runs).toHaveAttribute('aria-valuenow', '200');
  await page.getByRole('radio', { name: 'Expected value' }).click();
  await expect(page.getByText('Expected value runs the fight once')).toBeVisible();
});

test('axe finds nothing on the build screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('progressbar', { name: 'Monte Carlo runs' })).toHaveAttribute(
    'aria-valuenow',
    '200',
  );
  expect(await violationsOn(page)).toEqual([]);
});

test('the debug page is at /debug, and axe finds nothing on it', async ({ page }) => {
  await page.goto('/debug');
  await expect(page.getByText('Scenario, as JSON')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});
