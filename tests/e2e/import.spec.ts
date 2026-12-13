import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

/** The weapon's name and two mods, as the arsenal writes them, light on dark. */
const ARSENAL = `<div style="width:420px;padding:24px;background:#151820;color:#e8ecf4;
  font:22px/1.8 sans-serif">FELARX<br>Galvanized Hell<br>Blaze<br>Primary Merciless</div>`;

test('a screenshot of the arsenal is read, reviewed, then replaces the build (ABA-109)', async ({
  page,
  browser,
}) => {
  const arsenal = await browser.newPage();
  await arsenal.setContent(ARSENAL);
  const buffer = await arsenal.locator('div').screenshot();
  await arsenal.close();
  await page.goto('/build');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Import a build' });
  const image = { name: 'arsenal.png', mimeType: 'image/png', buffer };
  await dialog.locator('input[accept^="image/"]').setInputFiles(image);
  const slot1 = dialog.getByRole('row', { name: /^Slot 1 / });
  await expect(slot1).toContainText('Galvanized Hell, rank 10', { timeout: 60_000 });
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Replace build' }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Slot 1: Galvanized Hell, rank 10' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Slot 2: Blaze, rank 3' })).toBeVisible();
});
