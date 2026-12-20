import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('the footer starts the tutorial, a mod passes its step, and a reload keeps it (ABA-623)', async ({
  page,
}) => {
  await page.goto('/build');
  await expect(page.getByText('DoT DPS', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Tutorial' }).click();
  const bar = page.getByRole('region', { name: 'Tutorial' });
  await expect(bar.getByRole('heading', { name: 'Pick a target' })).toBeVisible();
  // Stuck to the foot of the page, it leaves the footer in view.
  await expect(page.getByRole('link', { name: 'Source on GitHub' })).toBeInViewport();
  await bar.getByRole('button', { name: 'Skip step' }).click();
  await bar.getByRole('button', { name: 'Next' }).click();
  await expect(bar.getByRole('heading', { name: 'Add a mod' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await page.getByRole('button', { name: 'Show mods' }).click();
  // Picked by key: Playwright's scrolling moves a phone's list between the press and the release.
  const mod = page.getByRole('row', { name: 'Primed Point Blank' });
  await mod.focus();
  // What is focused stops above the bar.
  const [row, foot] = await Promise.all([mod.boundingBox(), bar.boundingBox()]);
  expect((row?.y ?? 0) + (row?.height ?? 0)).toBeLessThanOrEqual(foot?.y ?? 0);
  await page.keyboard.press('Enter');
  await expect(bar.getByRole('heading', { name: 'Four more' })).toBeVisible();
  await page.reload();
  await expect(bar.getByText('4 of 13')).toBeVisible();
  await bar.getByRole('button', { name: 'Close the tutorial' }).click();
  await expect(bar).toBeHidden();
});
