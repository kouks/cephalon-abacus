import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

/** A mod's card in the arsenal: its name across the middle of a textured card, wrapped where long. */
const card = (name: string) => `<div style="height:100px;box-sizing:border-box;padding:0 8px;
  border:2px solid #8c7a55;border-radius:8px;display:grid;place-items:center;text-align:center;
  background:repeating-linear-gradient(45deg,#3a3f4a 0 5px,#2c3039 5px 11px)">${name}</div>`;

/**
 * A Felarx's mods spaced as the arsenal spaces them (ABA-354): two rows of four, and in a column of
 * its own the arcane's name, over the first row, and the exilus between the rows. Its fourth slot
 * holds a riven the player hasn't saved.
 */
const ARSENAL = `<div id="arsenal" style="display:grid;grid-template-columns:repeat(5,200px);
  gap:28px 30px;width:max-content;padding:30px;background:#14161c;color:#f2f2f2;
  font:600 19px/1.25 sans-serif">
  ${['Primed Point Blank', 'Primed Ravage', 'Critical Deceleration', 'Felarx Cori-acriata'].map(card).join('')}
  <div style="grid-row:1/3;grid-column:5">
    <div style="height:24px;margin:-10px 0 51px;color:#f0a040;text-align:center">Primary Merciless</div>
    ${card('Vigilante Supplies')}
  </div>
  ${['Blaze', 'Toxic Barrage', 'Charged Shell', 'Hell’s Chamber'].map(card).join('')}
</div>`;

test('a screenshot of the arsenal is read, reviewed, then replaces the build (ABA-109)', async ({
  page,
  browser,
}) => {
  const arsenal = await browser.newPage();
  await arsenal.setContent(ARSENAL);
  const buffer = await arsenal.locator('#arsenal').screenshot();
  await arsenal.close();
  await page.goto('/build');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Import a build' });
  const image = { name: 'arsenal.png', mimeType: 'image/png', buffer };
  await dialog.locator('input[accept^="image/"]').setInputFiles(image);
  const tile = (text: string) => dialog.getByRole('listitem').filter({ hasText: text });
  await expect(tile('Slot 1: Primed Point Blank')).toBeVisible({ timeout: 60_000 });
  await expect(tile('Slot 4: Riven')).toBeVisible();
  await expect(tile('Exilus: Vigilante Supplies')).toBeVisible();
  await expect(tile('Arcane: Primary Merciless')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Replace build' }).click();
  await expect(dialog).toBeHidden();
  const slot = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(slot('Slot 1: Primed Point Blank, rank 10')).toBeVisible();
  await expect(slot("Slot 8: Hell's Chamber, rank 5")).toBeVisible();
});
