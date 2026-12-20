import { expect, it } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { COMPANION_MODS, groupOf, isBuffFor, rowsOf } from './buffGroups';

const modules = [...library.modules.values()];

it('groups a companion’s mod, a debuff by what it does, and the rest as abilities', () => {
  expect(groupOf(moduleOf('vicious-bond'))).toBe('companion');
  expect(groupOf(moduleOf('reinforced-bond'))).toBe('companion');
  expect(groupOf(moduleOf('beguiling-lantern'))).toBe('vulnerability');
  expect(groupOf(moduleOf('hakchum'))).toBe('vulnerability');
  expect(groupOf(moduleOf('seeking-shuriken'))).toBe('strips');
  expect(groupOf(moduleOf('amalgam-argonak-metal-auger-buff'))).toBe('strips');
  expect(groupOf(moduleOf('roar'))).toBe('abilities');
  expect(groupOf(moduleOf('sonar'))).toBe('abilities');
});

it('lists companion mods the library has, so a renamed one fails here', () => {
  for (const id of COMPANION_MODS) expect(library.modules.has(id), id).toBe(true);
});

it('lists the buffs and debuffs that reach the weapon, not arcanes, mods or missions', () => {
  const primary = modules.filter(isBuffFor(weaponOf('braton'))).map(({ id }) => id);
  expect(primary).toEqual(expect.arrayContaining(['roar', 'sonar', 'reinforced-bond']));
  expect(primary).not.toContain('warcry');
  for (const id of ['arcane-avenger', 'serration', 'bold-venture'])
    expect(primary).not.toContain(id);
  const melee = modules.filter(isBuffFor(weaponOf('gram-prime'))).map(({ id }) => id);
  expect(melee).toContain('warcry');
});

it.each([
  {
    id: 'amalgam-furax-body-count-buff',
    fits: ['lex', 'regulators'],
    not: ['dex-pixia', 'braton'],
  },
  { id: 'amalgam-ripkas-true-steel-buff', fits: ['hek'], not: ['braton', 'lex'] },
  {
    id: 'amalgam-argonak-metal-auger-buff',
    fits: ['karyst-prime'],
    not: ['gram-prime', 'okina-prime', 'argonak'],
  },
  { id: 'chromatic-blade-heat', fits: ['exalted-blade'], not: ['gram-prime'] },
])('lists $id for the weapons its page names alone (ABA-541)', ({ id, fits, not }) => {
  const reaches = (weaponId: string) => isBuffFor(weaponOf(weaponId))(moduleOf(id));
  expect(fits.map(reaches)).toEqual(fits.map(() => true));
  expect(not.map(reaches)).toEqual(not.map(() => false));
});

it('puts the members of an exclusive group together, where the first of them is', () => {
  const ids = ['deaths-harvest', 'demonium', 'reap', 'roar'];
  const rows = rowsOf(ids.map(moduleOf)).map((row) => row.map(({ id }) => id));
  expect(rows).toEqual([['deaths-harvest', 'reap'], ['demonium'], ['roar']]);
});
