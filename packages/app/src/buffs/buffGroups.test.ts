import { expect, it } from 'vitest';

import { library, moduleOf } from '@/testing/library';

import { COMPANION_MODS, groupOf, isBuffFor, rowsOf } from './buffGroups';

const modules = [...library.modules.values()];

it('groups a companion’s mod, a debuff by what it does, and the rest as abilities', () => {
  expect(groupOf(moduleOf('vicious-bond'))).toBe('companion');
  expect(groupOf(moduleOf('reinforced-bond'))).toBe('companion');
  expect(groupOf(moduleOf('beguiling-lantern'))).toBe('vulnerability');
  expect(groupOf(moduleOf('hakchum'))).toBe('vulnerability');
  expect(groupOf(moduleOf('seeking-shuriken'))).toBe('strips');
  expect(groupOf(moduleOf('roar'))).toBe('abilities');
  expect(groupOf(moduleOf('sonar'))).toBe('abilities');
});

it('lists companion mods the library has, so a renamed one fails here', () => {
  for (const id of COMPANION_MODS) expect(library.modules.has(id), id).toBe(true);
});

it('lists the buffs and debuffs that reach the weapon’s slot, not arcanes, mods or missions', () => {
  const primary = modules.filter(isBuffFor('primary')).map(({ id }) => id);
  expect(primary).toEqual(expect.arrayContaining(['roar', 'sonar', 'reinforced-bond']));
  expect(primary).not.toContain('warcry');
  for (const id of ['arcane-avenger', 'serration', 'bold-venture'])
    expect(primary).not.toContain(id);
  expect(modules.filter(isBuffFor('melee')).map(({ id }) => id)).toContain('warcry');
});

it('puts the members of an exclusive group together, where the first of them is', () => {
  const ids = ['deaths-harvest', 'demonium', 'reap', 'roar'];
  const rows = rowsOf(ids.map(moduleOf)).map((row) => row.map(({ id }) => id));
  expect(rows).toEqual([['deaths-harvest', 'reap'], ['demonium'], ['roar']]);
});
