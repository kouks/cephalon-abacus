import { expect, type Page, test } from '@playwright/test';

/** The burst DPS headline's value. */
const burstOn = (page: Page) =>
  page.locator('dt', { hasText: /^Burst DPS$/ }).locator('xpath=following-sibling::dd[1]');

test('a shared link opens the same builds and results in a fresh browser', async ({
  browser,
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/build');
  await page.getByRole('button', { name: 'Actions for A · Felarx' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Label' }).fill('Viral');
  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByRole('radio', { name: 'Expected value' }).click();
  await expect(burstOn(page)).toHaveText(/\d/);
  const burst = await burstOn(page).textContent();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Link copied')).toBeVisible();
  // The e2e project has no DOM types: the page reads its clipboard by the expression's text.
  const link = String(await page.evaluate('navigator.clipboard.readText()'));
  expect(link).toMatch(/\/share#[\w-]+$/);

  const fresh = await (await browser.newContext()).newPage();
  await fresh.goto(link);
  await expect(fresh).toHaveURL(/\/build$/);
  await expect(
    fresh.getByRole('button', { name: 'A · Felarx · Viral', exact: true }),
  ).toBeVisible();
  await expect(fresh.getByRole('radio', { name: 'Expected value' })).toBeChecked();
  await expect(burstOn(fresh)).toHaveText(burst ?? 'no burst DPS read');
});
