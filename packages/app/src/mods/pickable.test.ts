import { expect, it } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { mostRankOf, pickableOf, rankFor } from './pickable';

const modules = [...library.modules.values()];
const soma = weaponOf('soma-prime');
const pick = (options: {
  kind?: 'mod' | 'exilus' | 'arcane';
  search?: string;
  equipped?: string[];
}) =>
  pickableOf({
    weapon: soma,
    kind: options.kind ?? 'mod',
    modules,
    equipped: (options.equipped ?? []).map(moduleOf),
    search: options.search ?? '',
  });

it('lists the mods that fit the weapon, by name, and finds them by any part of it', () => {
  const names = pick({ search: 'serration' }).map(({ mod }) => mod.name);
  expect(names).toEqual(['Amalgam Serration', 'Flawed Serration', 'Serration']);
  const all = pick({}).map(({ mod }) => mod.id);
  expect(all).not.toContain('hornet-strike');
  expect(all).not.toContain('primary-merciless');
});

it('lists only exilus mods for the exilus slot, and only arcanes for the arcane slot', () => {
  expect(pick({ kind: 'exilus' }).every(({ mod }) => mod.exilus === true)).toBe(true);
  expect(pick({ kind: 'arcane' }).map(({ mod }) => mod.id)).toContain('primary-merciless');
  expect(pick({ kind: 'arcane' }).every(({ mod }) => mod.kind === 'arcane')).toBe(true);
});

it('leaves out what is on already, and says what that excludes', () => {
  const found = pick({ search: 'serration', equipped: ['serration'] });
  expect(found.map(({ mod, clash }) => [mod.id, clash])).toEqual([
    ['amalgam-serration', "Can't go with Serration"],
    ['flawed-serration', "Can't go with Serration"],
  ]);
});

it("picks the rank chosen, or the mod's max where that is lower", () => {
  expect(rankFor(moduleOf('serration'), 7)).toBe(7);
  expect(rankFor(moduleOf('primary-merciless'), 10)).toBe(5);
  expect(mostRankOf(pick({ kind: 'arcane' }))).toBe(5);
});
