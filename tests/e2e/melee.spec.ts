import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(WCAG).analyze()).violations.map(
    ({ id, help }) => `${id}: ${help}`,
  );

test('a melee weapon is set up in its Melee dialog, and axe finds nothing on it or its button (ABA-383)', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const picker = page.getByRole('dialog', { name: 'Pick a weapon' });
  await picker.getByRole('combobox').fill('gram prime');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const weapon = page.getByRole('region', { name: 'Weapon and mods' });
  const capacity = weapon.getByRole('meter', { name: 'Capacity' });
  await expect(capacity).toHaveAttribute('aria-valuetext', '0 of 60');
  await weapon.getByRole('button', { name: 'Normal attack, No stance' }).click();
  const dialog = page.getByRole('dialog', { name: /^Melee/ });
  await dialog.getByRole('button', { name: /Stance/ }).click();
  await page.getByRole('option', { name: 'Cleaving Whirlwind' }).click();
  await dialog.getByText('Broken Bull').click();
  await expect(dialog.getByRole('radio', { name: 'Forward Broken Bull' })).toBeChecked();
  await dialog.getByRole('button', { name: /Heavy attack/ }).click();
  await page.getByRole('option', { name: 'At 12x combo' }).click();
  await expect(dialog.getByText('+10 capacity')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(
    weapon.getByRole('button', { name: 'Forward combo, Cleaving Whirlwind · Heavy at 12x' }),
  ).toBeVisible();
  await expect(capacity).toHaveAttribute('aria-valuetext', '0 of 70');
  // The button's two lines are in its name too.
  await expect(dialog).toBeHidden();
  expect(await violationsOn(page)).toEqual([]);
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await expect(band.getByRole('button', { name: /^Combat and effort/ })).toHaveCount(0);
});
