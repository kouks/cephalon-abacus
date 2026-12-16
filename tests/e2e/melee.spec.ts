import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(WCAG).analyze()).violations.map(
    ({ id, help }) => `${id}: ${help}`,
  );

/** 200 Monte Carlo runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

/** A first build, of Gram Prime. */
const gramPrime = async (page: Page) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const picker = page.getByRole('dialog', { name: 'Add build' });
  await picker.getByRole('combobox').fill('gram prime');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await picker.getByRole('button', { name: 'Add build' }).click();
};

test('a melee weapon is set up in its Melee dialog, and axe finds nothing on it or its button (ABA-383)', async ({
  page,
}) => {
  await gramPrime(page);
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

test('a melee run draws its combo counter on the graphs and the timeline, and axe finds nothing (ABA-385)', async ({
  page,
}) => {
  await gramPrime(page);
  const sample = page.getByRole('region', { name: /^Run \d+$/ });
  await expect(sample.getByRole('heading', { name: 'Damage' })).toBeVisible(RUNS_DONE);
  await sample.getByRole('button', { name: 'Combo', pressed: false }).click();
  const legend = sample.getByRole('list', { name: 'Combo in the window' });
  await expect(legend.getByText('Combo counter')).toBeVisible();
  await expect(legend).toContainText(/\d+ hits? · [\d.]+x/);
  expect(await violationsOn(page)).toEqual([]);
  await sample.getByRole('tab', { name: /^Timeline/ }).click();
  await expect(sample.getByText('Combo counter')).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});
