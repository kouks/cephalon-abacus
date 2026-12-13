import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** 200 Monte Carlo runs take several seconds in the Worker on a slow CI runner. */
const RUNS_DONE = { timeout: 30_000 };

/** The shots a search for one that set off a DoT steps through, at most. */
const MOST_STEPS = 40;

test.describe.configure({ timeout: 90_000 });

test('a shot’s tick opens beside its pellets, and axe finds nothing on the dialog', async ({
  page,
}) => {
  await page.goto('/build');
  const sample = page.getByRole('region', { name: /^Run \d+$/ });
  await expect(sample.getByRole('heading', { name: 'Damage' })).toBeVisible(RUNS_DONE);
  await sample.getByRole('slider', { name: /^Damage/ }).focus();
  await page.keyboard.press('ArrowRight');
  await sample.getByRole('button', { name: 'Every factor of this shot' }).click();
  const dialog = page.getByRole('dialog');
  const cards = dialog.getByRole('radiogroup', {
    name: 'The shot’s pellets, and the ticks it set off',
  });
  for (let step = 0; step < MOST_STEPS && (await cards.getByText('Ticks').count()) === 0; step++) {
    await dialog
      .getByRole('button', { name: /^Shot \d+$/ })
      .last()
      .click();
  }
  await cards
    .getByRole('radio', { name: / a tick/ })
    .first()
    .click();
  await expect(dialog.getByRole('table', { name: 'The tick’s factors' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
});
