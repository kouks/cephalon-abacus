import { expect, type Page, test } from '@playwright/test';

/**
 * A player's own screenshots, read for real (ABA-354): five arsenals and five rivens' cards, in
 * `screenshots/`. What they show is read off them by eye, slot by slot and stat by stat.
 */
const shot = (name: string) => `tests/e2e/screenshots/${name}.webp`;

// The reader is the same on a phone, and the ten take a while.
test.skip(({ isMobile }) => isMobile, 'Read once, on the desktop');

/** A large screenshot takes a slow CI runner longer than Playwright's 30 s. */
const READ = { timeout: 60_000 };
test.describe.configure({ timeout: 90_000 });

/** A first build, of this weapon. */
const buildOf = async (page: Page, weapon: string) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  const picker = page.getByRole('dialog', { name: 'Add build' });
  await picker.getByRole('combobox').fill(weapon);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await picker.getByRole('button', { name: 'Add build' }).click();
};

const list = (names: string) => names.split(', ');

const PYRANA = {
  on: 'Pyrana Prime',
  mods: list(
    'Riven, Magnetic Might, Primed Target Cracker, Galvanized Diffusion, Pistol Pestilence, Galvanized Shot, Primed Convulsion, Primed Heated Charge',
  ),
  side: ['Secondary Enervate', 'Primed Steady Hands'],
};

const PRAEDOS = {
  on: 'Praedos',
  mods: list(
    'Amalgam Organ Shatter, Primed Fury, Quickening, Magnetic Rush, Gladiator Might, Gladiator Vice, Gladiator Rush, Riven',
  ),
  side: ['Melee Careen', "Truth's Flame"],
  stance: 'Sovereign Outcast',
};

const FELARX = {
  on: 'Felarx',
  mods: list(
    'Frigid Blast, Caustic Ruinate, Galvanized Hell, Riven, Overkill, Primed Charged Shell, Galvanized Savvy, Primed Ammo Stock',
  ),
  side: ['Primary Deadhead', 'Galvanized Acceleration'],
};

/** Each arsenal, and the weapon the build has before: another, where the screenshot shows its own. */
const ARSENALS = [
  { name: 'arsenal-felarx', from: 'Pyrana Prime', ...FELARX },
  { name: 'arsenal-pyrana-prime', from: 'Felarx', ...PYRANA },
  { name: 'arsenal-pyrana-prime-untitled', from: 'Pyrana Prime', ...PYRANA },
  { name: 'arsenal-praedos', from: 'Felarx', ...PRAEDOS },
  { name: 'arsenal-praedos-untitled', from: 'Praedos', ...PRAEDOS },
];

/** A tile's text: "Slot 1: Blaze", with what the review says of a closest match after it. */
const tiles = (names: readonly string[], label: (at: number) => string) =>
  names.map((name, at) => new RegExp(`^${label(at)}: ${name}(, the closest name)?$`, 'u'));

for (const { name, from, on, mods, side, ...rest } of ARSENALS)
  test(`${name} reads to its weapon, every slot and its stance`, async ({ page }) => {
    await buildOf(page, from);
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import a build' });
    await dialog.locator('input[accept^="image/"]').setInputFiles(shot(name));
    const tilesIn = (label: string) =>
      dialog.getByRole('list', { name: label }).getByRole('listitem');
    await expect(tilesIn('Mods')).toHaveText(
      tiles(mods, (at) => `Slot ${String(at + 1)}`),
      READ,
    );
    await expect(tilesIn('Arcane and exilus')).toHaveText(
      tiles(side, (at) => (at === 0 ? 'Arcane' : 'Exilus')),
    );
    await expect(dialog.getByRole('heading', { level: 3 })).toHaveText(new RegExp(`${on}$`, 'u'));
    if ('stance' in rest) await expect(dialog.getByText(`Stance: ${rest.stance}`)).toBeVisible();
  });

const RIVENS = [
  {
    weapon: 'Praedos',
    stats: {
      'Attack Speed': '65.9%',
      'Critical Damage': '110.9%',
      'Status Damage': '109.8%',
      'Finisher Damage': '-100.2%',
    },
  },
  {
    weapon: 'Pyrana',
    stats: {
      'Fire Rate': '91.4%',
      Viral: '111.4%',
      Multishot: '129%',
      'Damage to Infested (multiplier)': '0.58',
    },
  },
  {
    weapon: 'Felarx',
    stats: {
      Damage: '203.1%',
      Multishot: '143%',
      'Ammo Efficiency': '55.6%',
      'Critical Chance': '-72.9%',
    },
  },
  {
    weapon: 'Perigale',
    stats: {
      'Critical Damage': '144.6%',
      Multishot: '104.6%',
      'Weak Point Damage': '277.9%',
      'Weapon Recoil': '79.8%',
    },
  },
  {
    weapon: 'Ocucor',
    stats: {
      'Critical Damage': '107.2%',
      Viral: '107.3%',
      Multishot: '125.3%',
      'Damage to Infested (multiplier)': '0.57',
    },
  },
];

for (const { weapon, stats } of RIVENS)
  test(`riven-${weapon.toLowerCase()} reads to its four stats`, async ({ page }) => {
    await buildOf(page, weapon);
    await page.getByRole('button', { name: 'Add riven' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add riven' });
    const image = shot(`riven-${weapon.toLowerCase()}`);
    await dialog.locator('input[accept^="image/"]').setInputFiles(image);
    for (const [stat, value] of Object.entries(stats))
      await expect(dialog.getByRole('textbox', { name: stat, exact: true })).toHaveValue(
        value,
        READ,
      );
  });
