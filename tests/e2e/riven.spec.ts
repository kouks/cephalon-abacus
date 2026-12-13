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

/** A riven's card as the game draws it: light text over textured purple, bright crystals and all. */
const CARD = `<div id="card" style="position:relative;width:300px;height:440px;border-radius:14px;
  overflow:hidden;border:3px solid #c9a6ff;font-family:sans-serif;color:#fff;text-align:center;
  background:radial-gradient(circle at 30% 20%, rgba(220,170,255,.85) 0 8%, transparent 9%),
    radial-gradient(circle at 75% 60%, rgba(200,140,255,.7) 0 6%, transparent 7%),
    repeating-linear-gradient(60deg, rgba(255,255,255,.08) 0 6px, transparent 6px 14px),
    linear-gradient(160deg, #6b3fa8, #3a1d66 55%, #8a5bd0)">
  <div style="position:absolute;top:14px;right:16px;font-size:20px">18</div>
  <div style="margin-top:150px;font-size:21px;color:#e2c8ff;text-shadow:0 0 4px #000">
    Felarx Cori-acriata</div>
  <div style="margin-top:22px;font-size:17px;line-height:1.55;text-shadow:0 1px 3px #000">
    +111.3% Toxin<br>+87.2% Critical Chance<br>+64.1% Multishot<br>-45.6% Zoom</div>
  <div style="position:absolute;bottom:18px;width:100%;font-size:14px;color:#d8c2ff">MR 12</div>
</div>`;

test('a screenshot of a riven fills the form, read in the browser (ABA-110)', async ({
  page,
  browser,
}) => {
  const card = await browser.newPage();
  await card.setContent(CARD);
  const buffer = await card.locator('#card').screenshot();
  await card.close();
  await page.goto('/build');
  await page.getByRole('button', { name: 'Add riven' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add riven' });
  const image = { name: 'riven.png', mimeType: 'image/png', buffer };
  await dialog.locator('input[accept^="image/"]').setInputFiles(image);
  await expect(dialog.getByRole('status')).toContainText('Read 4 stats', { timeout: 60_000 });
  const field = (name: string) => dialog.getByRole('textbox', { name, exact: true });
  await expect(field('Toxin')).toHaveValue('111.3%');
  await expect(field('Multishot')).toHaveValue('64.1%');
  await expect(field('Zoom')).toHaveValue('-45.6%');
  await expect(dialog.getByRole('button', { name: /Negative$/ })).toContainText('Zoom');
  expect(await violationsOn(page)).toEqual([]);
});
