import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

type Stat = { readonly place: string; readonly name: string; readonly value: string };

const pickStat = async (dialog: Locator, { place, name, value }: Stat) => {
  await dialog.getByRole('button', { name: new RegExp(place) }).click();
  await dialog.page().getByRole('option', { name, exact: true }).click();
  const field = dialog.getByRole('textbox', { name, exact: true });
  await field.fill(value);
  await field.press('Tab');
};

test('a riven typed in is named by its rolls, equipped, kept after a reload and exported', async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Add riven' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add riven' });
  await pickStat(dialog, { place: 'Positive 1', name: 'Critical Chance', value: '150' });
  await pickStat(dialog, { place: 'Positive 2', name: 'Multishot', value: '150' });
  await expect(dialog.getByText('Out of range. It rolls 96.2% to 117.6%')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await dialog.getByRole('textbox', { name: 'Critical Chance', exact: true }).fill('110');
  await dialog.getByRole('textbox', { name: 'Critical Chance', exact: true }).press('Tab');
  await expect(dialog.getByText('Felarx Saticron')).toBeVisible();
  await dialog.getByRole('button', { name: 'Save and equip' }).click();
  await expect(dialog).toBeHidden();
  const slot = page.getByRole('button', { name: 'Slot 1: Felarx Saticron, rank 8' });
  await expect(slot).toBeVisible();
  await page.reload();
  await expect(slot).toBeVisible();
  await page.getByRole('button', { name: 'Add riven' }).click();
  const yours = page.getByRole('listitem', { name: 'Felarx Saticron' });
  await expect(yours).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toBe('abacus-items.json');
});

/** Three stat lines as a riven's card writes them, light on dark. */
const CARD = `<div style="width:360px;padding:24px;background:#241a3a;color:#efe8ff;
  font:22px/1.6 sans-serif">+110% Critical Chance<br>+150% Multishot<br>-50% Toxin</div>`;

test('a screenshot of a riven fills the form, read in the browser (ABA-110)', async ({
  page,
  browser,
}) => {
  const card = await browser.newPage();
  await card.setContent(CARD);
  const buffer = await card.locator('div').screenshot();
  await card.close();
  await page.goto('/build');
  await page.getByRole('button', { name: 'Add riven' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add riven' });
  const image = { name: 'riven.png', mimeType: 'image/png', buffer };
  await dialog.locator('input[accept^="image/"]').setInputFiles(image);
  await expect(dialog.getByRole('status')).toContainText('Read 3 stats', { timeout: 60_000 });
  await expect(dialog.getByRole('textbox', { name: 'Multishot', exact: true })).toHaveValue('150%');
  await expect(dialog.getByText('-50% Toxin')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});
