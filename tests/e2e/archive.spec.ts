import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

test('a build archived leaves the tabs for the archive, opens from there and is deleted there (ABA-501)', async ({
  page,
}) => {
  await page.goto('/build');
  await expect(page.getByText('DoT DPS').first()).toBeVisible();
  await page.getByRole('button', { name: 'Build', exact: true }).click();
  await page.getByRole('combobox', { name: 'Weapon' }).fill('braton');
  // Picked by key, as a phone's tray covers the list: once it is filtered, the Braton is first.
  await expect(page.getByRole('option', { name: 'Braton', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByRole('dialog').getByRole('button', { name: 'Add build' }).click();
  await page.getByRole('button', { name: 'Actions for A · Felarx' }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  const builds = page.getByRole('list', { name: 'Builds' });
  await expect(builds.getByRole('button', { name: 'A · Braton', exact: true })).toBeVisible();
  const shelf = page.getByRole('button', { name: 'Archive', exact: true });
  await shelf.click();
  const archive = page.getByRole('dialog', { name: 'Archive' });
  await expect(archive.getByRole('button', { name: 'Restore Felarx' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  // A name pressed restores it as well as opening it: what is archived is never on screen.
  await archive.getByRole('button', { name: 'Felarx', exact: true }).click();
  await expect(page).toHaveTitle('Felarx – Cephalon Abacus');
  await expect(builds.getByRole('button', { name: 'B · Felarx', exact: true })).toBeVisible();
  await expect(shelf).toHaveCount(0);
  await page.getByRole('button', { name: 'Actions for B · Felarx' }).click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await shelf.click();
  await archive.getByRole('button', { name: 'Delete Felarx' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete build' }).click();
  await expect(shelf).toHaveCount(0);
  await expect(builds.getByRole('button', { name: 'A · Braton', exact: true })).toBeFocused();
});
