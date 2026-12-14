import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('the buff list scrolls on its own, so a buff ticked far down shows its chip at once', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'On a phone the parts stack, and the dialog scrolls instead (ABA-402).');
  await page.goto('/build');
  const band = page.getByRole('region', { name: 'Fight conditions' });
  await band.getByRole('button', { name: /^Buffs and debuffs/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Fight conditions' });
  // Its label, as a hand clicks it: the box itself is hidden, as React Aria draws its own.
  const last = dialog.getByRole('checkbox').last();
  await last.locator('xpath=ancestor::label[1]').click();
  await expect(last).toBeChecked();
  const inFight = dialog.getByRole('region', { name: 'In the fight' });
  await expect(inFight.getByRole('group').first()).toBeInViewport();
  await expect(
    dialog.getByRole('searchbox', { name: 'Search buffs and debuffs' }),
  ).toBeInViewport();
  await expect(dialog.getByRole('tab', { name: 'Buffs and debuffs' })).toBeInViewport();
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
});
