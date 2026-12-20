import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('the end sets the build beside the bare weapon, and goes on to the app (ABA-626)', async ({
  page,
}) => {
  await page.goto('/build');
  await expect(page.getByRole('heading', { name: '200 runs' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Tutorial' }).click();
  const bar = page.getByRole('region', { name: 'Tutorial' });
  const end = page.getByRole('dialog', { name: 'Tutorial complete' });
  while (!(await end.isVisible()))
    await bar.getByRole('button', { name: /^(Skip step|Next)$/ }).click();
  await expect(end.getByRole('table')).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
  // The build is bare too here: the two are the same fight.
  const dps = end.getByRole('row', { name: /^DPS/ }).getByRole('cell');
  await expect(dps.first()).toHaveText(/^[\d,]+$/);
  await expect(dps.last()).toHaveText(await dps.first().innerText());
  await expect(end.getByText('None in 20 s')).toHaveCount(2);
  expect(await violationsOn(page)).toEqual([]);
  await end.getByRole('button', { name: 'Compare it with another build' }).click();
  await expect(page.getByRole('dialog', { name: 'Add build' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Tutorial' })).toBeVisible();
  await expect(end).toBeHidden();
});
