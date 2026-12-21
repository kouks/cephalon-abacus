import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe.configure({ timeout: 60_000 });

test('the landing page shows a real shot and its runs, and axe finds nothing on it', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'A Warframe DPS calculator and damage simulator that shows every factor',
  );
  await expect(page.getByRole('radiogroup', { name: /pellets/i })).toBeVisible();
  await expect(page.getByRole('table', { name: 'In-game tests' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Featured builds' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
});

test('a featured build’s card opens the build screen on its build (ABA-497)', async ({ page }) => {
  await page.goto('/');
  const card = page.getByRole('region', { name: 'Featured builds' }).getByRole('link').first();
  const name = await card.textContent();
  await card.click();
  await expect(page).toHaveURL(/\/build$/);
  await expect(page.getByRole('button', { name: `A · ${name ?? ''}`, exact: true })).toBeVisible();
});

test('a stat a featured build changes opens its sums beside it, and axe finds nothing (ABA-583)', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('region', { name: 'Featured builds' }).getByRole('link').first().click();
  const damage = page
    .getByRole('button', { name: /^Damage: .* → .*, where it comes from$/ })
    .first();
  // The card is a link before the app is live, so its click can load the page anew (ABA-653).
  await damage.waitFor();
  // A mouse moves over the page before it reaches the button, which tells React Aria it's a mouse.
  await page.mouse.move(5, 5);
  await damage.hover();
  const sums = page.getByRole('tooltip');
  await expect(sums).toContainText('Base');
  const value = await damage.locator('strong').textContent();
  await expect(sums.locator('span').last()).toHaveText(value ?? '');
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(sums).toBeHidden();
});

test('its call picks a weapon, and the build screen starts on it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add build' });
  await dialog.getByRole('combobox', { name: 'Weapon' }).fill('laetum');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', { name: 'Add build' }).click();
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
  await expect(page.getByRole('radiogroup', { name: /pellets/i })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
  await page.getByRole('button', { name: 'A · Felarx', exact: true }).click();
  await expect(page).toHaveURL(/\/build$/);
});
