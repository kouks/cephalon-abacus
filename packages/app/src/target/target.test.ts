import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';

import { type ClemLayers, clemOf, enemyOptions, factionOptions, isClem, layersOf } from './target';

it('lists each faction with an enemy, and how many it has', () => {
  const factions = factionOptions(library);
  expect(factions[0]).toEqual({ id: 'grineer', label: 'Grineer', badge: '231' });
  expect(factions.find(({ id }) => id === 'narmer')).toBeUndefined();
});

it("lists a faction's enemies by name, an Eximus and a boss with a badge", () => {
  const grineer = enemyOptions(library, 'grineer');
  expect(grineer.find(({ id }) => id === 'lancer')?.badge).toBeUndefined();
  expect(grineer.find(({ id }) => id === 'heavy-gunner-eximus')?.badge).toBe('Eximus');
  expect(grineer.some(({ badge }) => badge === 'Boss')).toBe(true);
  expect(grineer.map(({ label }) => label)).toEqual(
    grineer.map(({ label }) => label).toSorted((a, b) => a.localeCompare(b)),
  );
});

const MIXES = [
  { armor: true, shields: false, overguard: false },
  { armor: false, shields: false, overguard: false },
  { armor: true, shields: true, overguard: false },
  { armor: true, shields: false, overguard: true },
  { armor: true, shields: true, overguard: true },
  { armor: false, shields: true, overguard: false },
  { armor: false, shields: false, overguard: true },
  { armor: false, shields: true, overguard: true },
];

/** Its armor, shields and Overguard at its base level, as Pavel set them (ABA-500). */
const baseOf = ({ armor, shields, overguard }: ClemLayers) => [
  armor ? 2700 : 0,
  shields ? 250_000 : 0,
  overguard ? 240 : 0,
];

it('names a Clem for each mix of its layers, each in the library, and reads its layers back (ABA-500)', () => {
  const ids = MIXES.map(clemOf);
  expect(ids.slice(0, 2)).toEqual(['clem', 'clem-armorless']);
  expect(new Set(ids).size).toBe(8);
  for (const mix of MIXES) {
    const id = clemOf(mix);
    expect([layersOf(id), isClem(id)]).toEqual([mix, true]);
    const clem = must(library.enemies.get(id), id);
    expect([clem.baseArmor, clem.baseShield, clem.baseOverguard]).toEqual(baseOf(mix));
  }
  expect(isClem('lancer')).toBe(false);
});
