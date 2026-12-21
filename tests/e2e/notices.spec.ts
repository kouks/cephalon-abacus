import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

/** What the app must meet on every screen (CLAUDE.md, Accessibility). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const violationsOn = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
};

/** An Acceltra with Primary Deadhead, aimed at a head: it reads the open rule of blasts near one (T-102). */
const NEAR_HEAD = {
  builds: [
    {
      id: '1',
      name: 'Acceltra',
      build: {
        weaponId: 'acceltra',
        modules: [{ moduleId: 'primary-deadhead' }],
        conditionals: { all: 'on', overrides: [] },
        elementOrder: [],
      },
      slots: { arcane: { moduleId: 'primary-deadhead' } },
    },
  ],
  selected: '1',
  nextId: 2,
  shared: {
    enemy: { id: 'clem-armorless', level: 9999, steelPath: true, modifiers: [] },
    aim: { head: 1, body: 0, missBy: 0 },
    distance: 10,
    duration: 20,
    mode: 'montecarlo',
  },
};

test('a status added in the target dialog closes its list, and what the build assumes shows', async ({
  page,
}) => {
  await page.addInitScript((kept) => {
    localStorage.setItem('abacus.builds.v1', kept);
  }, JSON.stringify(NEAR_HEAD));
  await page.goto('/build');
  await page.getByRole('button', { name: 'Change target' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change target' });
  await dialog.getByRole('button', { name: /Add a status/ }).click();
  await page.getByRole('option', { name: 'Status Chance Vulnerability' }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Use this target' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'Show 1 assumed' }).click();
  const notices = page.getByRole('dialog', { name: 'Left out of the numbers' });
  await expect(notices.getByText('Open until T-102').first()).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
  await notices.getByRole('button', { name: /^All \d+ assumptions$/ }).click();
  await expect(notices.getByRole('link', { name: 'T-81' })).toBeVisible();
  expect(await violationsOn(page)).toEqual([]);
});
