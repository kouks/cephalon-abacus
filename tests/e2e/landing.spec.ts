import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** The showcase's 200 runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

test.describe.configure({ timeout: 60_000 });

test('the landing page shows a real shot and its runs, and axe finds nothing on it', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'A Warframe damage calculator that shows every factor',
  );
  await expect(page.getByRole('radiogroup', { name: /pellets/i })).toBeVisible(RUNS_DONE);
  await expect(page.getByRole('table', { name: 'In-game tests' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
});

test('its call picks a weapon, and the build screen starts on it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Pick a weapon' });
  await dialog.getByRole('combobox', { name: 'Weapon' }).fill('laetum');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/build$/);
  await expect(page.getByRole('button', { name: 'A · Laetum', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'A · Laetum', exact: true })).toBeVisible();
});

test('with builds kept, it has their tabs, each opening the build screen, and axe finds nothing', async ({
  page,
}) => {
  await page.goto('/build');
  await expect(page.getByRole('button', { name: 'A · Felarx', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Cephalon Abacus' }).click();
  await expect(page.getByRole('button', { name: 'Create a build' }).first()).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: /pellets/i })).toBeVisible(RUNS_DONE);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
  await page.getByRole('button', { name: 'A · Felarx', exact: true }).click();
  await expect(page).toHaveURL(/\/build$/);
});
