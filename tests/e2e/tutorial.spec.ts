import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test } from '@playwright/test';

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
  // Stuck to the foot of the page, it leaves the footer in view at the page's end.
  await page.evaluate('window.scrollTo(0, 1e6)');
  await expect(page.getByRole('link', { name: 'Source on GitHub' })).toBeInViewport();
  await bar.getByRole('button', { name: 'Skip step' }).click();
  await bar.getByRole('button', { name: 'Next' }).click();
  await expect(bar.getByRole('heading', { name: 'Add a mod' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await page.getByRole('button', { name: 'Show mods' }).click();
  // Picked by key: Playwright's scrolling moves a phone's list between the press and the release.
  const mod = page.getByRole('row', { name: 'Primed Point Blank' });
  await mod.focus();
  // What is focused stops above the bar, to the pixel.
  const [row, foot] = await Promise.all([mod.boundingBox(), bar.boundingBox()]);
  expect((row?.y ?? 0) + (row?.height ?? 0)).toBeLessThan((foot?.y ?? 0) + 1);
  await page.keyboard.press('Enter');
  await expect(bar.getByRole('heading', { name: 'Four more' })).toBeVisible();
  await page.reload();
  await expect(bar.getByText('4 of 13')).toBeVisible();
  await bar.getByRole('button', { name: 'Close the tutorial' }).click();
  await expect(bar).toBeHidden();
});

const bottomOf = async (part: Locator) => {
  const box = await part.boundingBox();
  return (box?.y ?? 0) + (box?.height ?? 0);
};

const topOf = async (part: Locator) => (await part.boundingBox())?.y ?? 0;

/** Above the bar, once the bar has measured itself and what is over it has moved up. */
const expectAbove = (part: Locator, bar: Locator) =>
  expect(async () => {
    expect(await bottomOf(part)).toBeLessThanOrEqual(await topOf(bar));
  }).toPass({ timeout: 5000 });

test('the bar stays in reach over a dialog, which leaves it room, as a toast does (ABA-625)', async ({
  page,
}) => {
  await page.goto('/share#not-a-build');
  await page.getByRole('button', { name: 'Tutorial' }).click();
  const bar = page.getByRole('region', { name: 'Tutorial' });
  // The link that isn't a build says so over the bar, not on it.
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await expectAbove(page.getByRole('alertdialog'), bar);
  await page.getByRole('button', { name: /^Change target/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Change target' });
  await expect(dialog).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await expectAbove(dialog, bar);
  // A press on it leaves the dialog open, and F6 goes to it from inside.
  await bar.getByRole('button', { name: 'Skip step' }).click();
  await expect(bar.getByRole('heading', { name: 'The numbers' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).focus();
  await page.keyboard.press('F6');
  await expect(bar.getByRole('button', { name: 'Next' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(bar.getByRole('heading', { name: 'Add a mod' })).toBeVisible();
  await expect(dialog).toBeVisible();
});
