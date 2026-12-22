import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** WCAG 2.2 AA, as every screen is held to. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test('a guide opens from the landing page, whole, and axe finds nothing on it (ABA-651)', async ({
  page,
}) => {
  await page.goto('/');
  // The live page: its links load a guide, as the build serves it.
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: 'How damage is calculated' }).click();
  await expect(page).toHaveURL(/\/guides\/damage-calculation$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'How Warframe calculates damage, step by step',
  );
  await expect(page.getByRole('link', { name: /^Corecracker/ })).toHaveAttribute(
    'href',
    /^\/share#/,
  );
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations).toEqual([]);
});

test('the guides’ page lists every guide, and axe finds nothing on it (ABA-651)', async ({
  page,
}) => {
  await page.goto('/guides');
  const guides = page.getByRole('region', { name: 'Warframe damage guides' });
  await expect(guides.getByRole('link')).toHaveCount(5);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations).toEqual([]);
});
