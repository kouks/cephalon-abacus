import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

/** A mod's card in the arsenal: its name low on a textured card, wrapped where it is long. */
const card = (
  name: string,
  colour = '#f2f2f2',
) => `<div style="height:210px;border:2px solid #8c7a55;
  border-radius:8px;display:flex;align-items:flex-end;justify-content:center;padding:0 8px 40px;
  background:repeating-linear-gradient(45deg,#3a3f4a 0 5px,#2c3039 5px 11px);color:${colour};
  font:600 19px/1.25 sans-serif;text-align:center">${name}</div>`;

/** A Felarx's mods as the arsenal lays them out: two rows of four, the arcane and the exilus right. */
const ARSENAL = `<div id="arsenal" style="display:grid;grid-template-columns:repeat(4,150px) 170px;
  gap:24px;width:max-content;padding:30px;background:#14161c">
  ${['Primed Point Blank', 'Primed Ravage', 'Critical Deceleration', 'Galvanized Hell'].map((n) => card(n)).join('')}
  ${card('Primary Merciless', '#f0a040')}
  ${['Blaze', 'Toxic Barrage', 'Charged Shell', 'Hell’s Chamber'].map((n) => card(n)).join('')}
  ${card('Vigilante Supplies')}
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
  const slot1 = dialog.getByRole('row', { name: /^Slot 1 / });
  await expect(slot1).toContainText('Primed Point Blank, rank 10', { timeout: 60_000 });
  await expect(dialog.getByRole('row', { name: /^Exilus / })).toContainText('Vigilante Supplies');
  await expect(dialog.getByRole('row', { name: /^Arcane / })).toContainText('Primary Merciless');
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Replace build' }).click();
  await expect(dialog).toBeHidden();
  const slot = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(slot('Slot 1: Primed Point Blank, rank 10')).toBeVisible();
  await expect(slot("Slot 8: Hell's Chamber, rank 5")).toBeVisible();
});
