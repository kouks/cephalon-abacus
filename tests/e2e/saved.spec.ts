import { expect, test } from '@playwright/test';

test('a reload keeps the builds and run settings, and the name leads home and back', async ({
  page,
}) => {
  await page.goto('/build');
  await page.getByRole('button', { name: 'Actions for A · Felarx' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Label' }).fill('Viral');
  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByRole('radio', { name: 'Expected value' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'A · Felarx · Viral', exact: true })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Expected value' })).toBeChecked();
  await page.getByRole('link', { name: 'Cephalon Abacus' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page.getByRole('button', { name: 'A · Felarx · Viral', exact: true })).toBeVisible();
});
