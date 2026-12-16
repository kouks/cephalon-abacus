import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

/** The weapon's crit chance, base → modded, as its card shows it. */
const critChanceOn = (page: Page) =>
  page
    .locator('dt', { hasText: /^Critical chance$/ })
    .first()
    .locator('xpath=following-sibling::dd[1]');

/** A Felarx riven of +110% crit chance and +150% multishot, typed in and equipped. */
const addRiven = async (page: Page) => {
  await page.getByRole('button', { name: 'Add riven' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add riven' });
  for (const [place, name, value] of [
    ['Positive 1', 'Critical Chance', '110'],
    ['Positive 2', 'Multishot', '150'],
  ] as const) {
    // Typed and picked by keys: Playwright's scrolling hides a phone's list of stats while it clicks.
    const stat = dialog.getByRole('combobox', { name: place, exact: true });
    await stat.click();
    await stat.pressSequentially(name);
    await stat.press('ArrowDown');
    await stat.press('Enter');
    await dialog.getByRole('textbox', { name, exact: true }).fill(value);
    await dialog.getByRole('textbox', { name, exact: true }).press('Tab');
  }
  await dialog.getByRole('button', { name: 'Save and equip' }).click();
  await expect(page.getByRole('button', { name: 'Slot 1: Felarx Saticron, rank 8' })).toBeVisible();
};

test('a riven edited in the manager changes on every build it is on, and holds after a reload (ABA-510)', async ({
  page,
}) => {
  await page.goto('/build');
  await addRiven(page);
  const before = await critChanceOn(page).textContent();
  await page.getByRole('button', { name: 'Rivens', exact: true }).click();
  const manager = page.getByRole('dialog', { name: 'Rivens' });
  await manager.getByRole('button', { name: 'Actions for Felarx Saticron' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  const editing = page.getByRole('dialog', { name: 'Edit riven' });
  await expect(editing.getByText('On A · Felarx')).toBeVisible();
  await expect(manager).toBeHidden();
  const critChance = editing.getByRole('textbox', { name: 'Critical Chance', exact: true });
  await expect(critChance).toHaveValue('110%');
  expect(await violationsOn(page)).toEqual([]);
  await critChance.fill('120');
  await critChance.press('Tab');
  await editing.getByRole('button', { name: 'Save riven' }).click();
  await expect(editing).toBeHidden();
  // Its rolls name it anew: crit chance now rolls the higher of the two.
  const row = manager.getByRole('row', { name: 'Felarx Critacan' });
  await expect(row).toContainText('+120% Critical Chance');
  await expect(manager.getByRole('button', { name: 'Actions for Felarx Critacan' })).toBeFocused();
  await page.keyboard.press('Escape');
  const edited = page.getByRole('button', { name: 'Slot 1: Felarx Critacan, rank 8' });
  await expect(edited).toBeVisible();
  await expect(critChanceOn(page)).not.toHaveText(before ?? 'no crit chance read');
  const after = await critChanceOn(page).textContent();
  await expect(page.getByText('Some of your builds are gone from the library')).toHaveCount(0);
  await page.reload();
  await expect(edited).toBeVisible();
  await expect(critChanceOn(page)).toHaveText(after ?? 'no crit chance read');
});
