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
  await expect(page).toHaveTitle('Felarx · Viral – Cephalon Abacus');
  await page.getByRole('link', { name: 'Cephalon Abacus' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page).toHaveTitle('Warframe DPS Calculator & Damage Simulator – Cephalon Abacus');
  await page.goBack();
  await expect(page.getByRole('button', { name: 'A · Felarx · Viral', exact: true })).toBeVisible();
});

/** A riven for the Felarx, as the browser keeps a user's items (ABA-351). */
const userItems = {
  'user/mods/mods.json': {
    schemaVersion: 1,
    gameVersion: '44.1.4.1',
    source: 'https://wiki.warframe.com/w/Riven_Mods',
    items: [
      {
        id: 'user:felarx-critatis',
        name: 'Felarx Critatis',
        source: 'https://wiki.warframe.com/w/Riven_Mods',
        gameVersion: '44.1.4.1',
        kind: 'riven',
        rank: { max: 8, perRank: 'linear' },
        description: ['+136.7% Critical Chance', '+64% Multishot'],
        compat: { slots: ['primary'], classes: ['shotgun'] },
        effects: [
          { bucket: 'crit.chance', op: 'STACKING_MULTIPLY', value: 1.367 },
          { bucket: 'multishot', op: 'STACKING_MULTIPLY', value: 0.64 },
        ],
      },
    ],
  },
};

test('a riven the browser kept is in the library, and a build keeps it after a reload', async ({
  page,
}) => {
  await page.addInitScript((kept) => {
    localStorage.setItem('abacus.user.v1', kept);
  }, JSON.stringify(userItems));
  await page.goto('/build');
  await page.getByRole('button', { name: 'Show mods' }).click();
  await page.getByRole('searchbox', { name: 'Search mods' }).fill('felarx critatis');
  await page.getByRole('row', { name: /Felarx Critatis/ }).click();
  const slot = page.getByRole('button', { name: 'Slot 1: Felarx Critatis, rank 8' });
  await expect(slot).toBeVisible();
  await page.reload();
  await expect(slot).toBeVisible();
  // A build kept before ABA-509 names it by its name: it follows it to the id its stats make.
  const BUILDS = 'abacus.builds.v1';
  const HASHED = /"user:riven-[0-9a-f]{8}"/g;
  expect(await page.evaluate((key) => localStorage.getItem(key), BUILDS)).toMatch(HASHED);
  await page.evaluate(
    ({ key, hashed }) => {
      const kept = localStorage.getItem(key) ?? '';
      localStorage.setItem(key, kept.replace(new RegExp(hashed, 'g'), '"user:felarx-critatis"'));
    },
    { key: BUILDS, hashed: HASHED.source },
  );
  await page.reload();
  await expect(slot).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), BUILDS)).toMatch(HASHED);
});
