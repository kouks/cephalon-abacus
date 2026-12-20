import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

const barOn = (page: Page) => page.getByRole('region', { name: 'Tutorial' });

test('a first visit is offered the tutorial, and Not now puts it away for good (ABA-627)', async ({
  page,
}) => {
  await page.goto('/build');
  const bar = barOn(page);
  await expect(bar.getByRole('heading', { name: 'First build' })).toBeInViewport();
  expect(await violationsOn(page)).toEqual([]);
  await bar.getByRole('button', { name: 'Not now' }).click();
  await expect(bar).toBeHidden();
  await expect(page.getByRole('button', { name: 'Tutorial' })).toBeFocused();
  await page.reload();
  await expect(page.getByText('DoT DPS', { exact: true })).toBeVisible();
  await expect(bar).toBeHidden();
});

test('the offer starts the tutorial on the weapon picked, the keyboard staying in the bar (ABA-627)', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const picker = page.getByRole('dialog', { name: 'Add build' });
  await picker.getByRole('combobox').fill('Laetum');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await picker.getByRole('button', { name: 'Add build' }).click();
  const bar = barOn(page);
  await bar.getByRole('button', { name: 'Start' }).focus();
  await page.keyboard.press('Enter');
  await expect(bar.getByRole('heading', { name: 'Pick a target' })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Skip step' })).toBeFocused();
});
