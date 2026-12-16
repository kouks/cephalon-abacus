import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('a Kuva weapon’s Valence bonus adds its element to the damage, and axe finds nothing', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const picker = page.getByRole('dialog', { name: 'Add build' });
  await picker.getByRole('combobox').fill('kuva hek');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await picker.getByRole('button', { name: 'Add build' }).click();
  const weapon = page.getByRole('region', { name: 'Weapon and mods' });
  // Each firing mode lists it: the chosen one's comes first (ABA-399).
  const cold = weapon.getByRole('term').filter({ hasText: 'Cold' }).first();
  await expect(weapon.getByRole('group', { name: 'Valence bonus' })).toBeVisible();
  await expect(cold).toHaveCount(0);
  await weapon.getByRole('button', { name: /Valence bonus, element$/ }).click();
  await page.getByRole('option', { name: 'Cold' }).click();
  await expect(cold).toBeVisible();
  await expect(
    weapon.getByRole('textbox', { name: 'Valence bonus, share of base damage' }),
  ).toHaveValue('60%');
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
});
