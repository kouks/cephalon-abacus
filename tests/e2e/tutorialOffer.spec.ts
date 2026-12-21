import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

const offerOn = (page: Page) => page.getByRole('dialog', { name: 'Tutorial' });
const barOn = (page: Page) => page.getByRole('region', { name: 'Tutorial' });

// A first visit: the browser keeps nothing.
test.use({ storageState: { cookies: [], origins: [] } });

test('a first visit is offered the tutorial until it is answered, and Not now is for good (ABA-648)', async ({
  page,
}) => {
  await page.goto('/build');
  const offer = offerOn(page);
  await expect(offer.getByRole('heading', { name: 'First build' })).toBeInViewport();
  expect(await violationsOn(page)).toEqual([]);
  // A press outside it is no answer, and a reload brings it back.
  await page.mouse.click(4, 4);
  await expect(offer).toBeVisible();
  await page.reload();
  await expect(offer).toBeVisible();
  await offer.getByRole('button', { name: 'Not now' }).click();
  await expect(offer).toBeHidden();
  await expect(page.getByRole('button', { name: 'Tutorial' })).toBeFocused();
  await page.reload();
  await expect(page.getByText('DoT DPS', { exact: true })).toBeVisible();
  await expect(offer).toBeHidden();
});

test('the offer starts the tutorial on the weapon picked, the keyboard going on to the bar (ABA-648)', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const picker = page.getByRole('dialog', { name: 'Add build' });
  await picker.getByRole('combobox').fill('Laetum');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await picker.getByRole('button', { name: 'Add build' }).click();
  const offer = offerOn(page);
  await offer.getByRole('button', { name: 'Start' }).focus();
  await page.keyboard.press('Enter');
  await expect(offer).toBeHidden();
  const bar = barOn(page);
  await expect(bar.getByRole('heading', { name: 'Pick a target' })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Show me' })).toBeFocused();
});
