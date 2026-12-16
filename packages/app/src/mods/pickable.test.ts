import { expect, it } from 'vitest';

import { library, moduleOf, weaponOf } from '@/testing/library';

import { drainAt } from './drain';
import { elementPartsOf, maxRankOf, pickableOf, type PickOrder } from './pickable';

const modules = [...library.modules.values()];
const soma = weaponOf('soma-prime');
const parts = elementPartsOf(library.damageTypes);
const pick = (options: {
  kind?: 'mod' | 'exilus' | 'arcane';
  search?: string;
  equipped?: string[];
  polarity?: 'madurai' | 'naramon';
  order?: PickOrder;
}) =>
  pickableOf({
    weapon: soma,
    kind: options.kind ?? 'mod',
    modules,
    equipped: (options.equipped ?? []).map(moduleOf),
    search: options.search ?? '',
    parts,
    polarity: options.polarity,
    order: options.order ?? 'name',
  });

const said = (search: string) =>
  pick({ search }).map(({ mod }) => (mod.description ?? []).join(' ').toLowerCase());

it('lists the mods that fit the weapon, by name, and finds them by any part of it', () => {
  const names = pick({ search: 'serration' }).map(({ mod }) => mod.name);
  expect(names).toEqual([
    'Amalgam Serration',
    'Flawed Serration',
    'Serration',
    'Spectral Serration',
  ]);
  const all = pick({}).map(({ mod }) => mod.id);
  expect(all).not.toContain('hornet-strike');
  expect(all).not.toContain('primary-merciless');
});

it('lists only exilus mods for the exilus slot, and only weapon arcanes for the arcane slot', () => {
  expect(pick({ kind: 'exilus' }).every(({ mod }) => mod.exilus === true)).toBe(true);
  const arcanes = pick({ kind: 'arcane' }).map(({ mod }) => mod.id);
  expect(arcanes).toContain('primary-merciless');
  expect(arcanes).not.toContain('arcane-avenger');
  expect(pick({ kind: 'arcane' }).every(({ mod }) => mod.kind === 'arcane')).toBe(true);
});

it('leaves out what is on already, and says what that excludes', () => {
  const found = pick({ search: 'serration', equipped: ['serration'] });
  expect(found.map(({ mod, clash }) => [mod.id, clash])).toEqual([
    ['amalgam-serration', "Can't go with Serration"],
    ['flawed-serration', "Can't go with Serration"],
    ['spectral-serration', "Can't go with Serration"],
  ]);
});

it('marks every other riven while one is on', () => {
  const riven = (id: string) => ({
    ...moduleOf('vital-sense'),
    id,
    name: id,
    kind: 'riven' as const,
  });
  const [on, other] = [riven('Soma Critacron'), riven('Soma Visi-ata')];
  const found = pickableOf({
    weapon: soma,
    kind: 'mod',
    modules: [...modules, on, other],
    equipped: [on],
    search: '',
    parts,
    polarity: undefined,
    order: 'name',
  });
  const rivens = found.filter(({ mod }) => mod.kind === 'riven');
  expect(rivens).toEqual([{ mod: other, clash: "Can't go with Soma Critacron" }]);
});

it('picks a mod at its max rank', () => {
  expect(maxRankOf(moduleOf('serration'))).toBe(10);
  expect(maxRankOf(moduleOf('primary-merciless'))).toBe(5);
});

it('finds a mod by what it does: "toxin" lists every Toxin mod', () => {
  const ids = pick({ search: 'toxin' }).map(({ mod }) => mod.id);
  expect(ids).toContain('infected-clip');
  expect(said('toxin').every((text) => text.includes('toxin'))).toBe(true);
});

it('finds the mods of the elements a combined one is made of: "viral" lists Toxin and Cold', () => {
  const ids = pick({ search: 'viral' }).map(({ mod }) => mod.id);
  expect(ids).toEqual(expect.arrayContaining(['infected-clip', 'cryo-rounds']));
  expect(said('viral').every((text) => text.includes('toxin') || text.includes('cold'))).toBe(true);
});

it('finds them by the start of a combined element’s name too: "vira", "corro"', () => {
  expect(pick({ search: 'vira' }).map(({ mod }) => mod.id)).toEqual(
    expect.arrayContaining(['infected-clip', 'cryo-rounds']),
  );
  expect(pick({ search: 'corro' }).map(({ mod }) => mod.id)).toEqual(
    expect.arrayContaining(['infected-clip', 'stormbringer']),
  );
});

it('keeps only the polarity asked for', () => {
  const found = pick({ polarity: 'naramon' });
  expect(found.length).toBeGreaterThan(0);
  expect(found.every(({ mod }) => mod.polarity === 'naramon')).toBe(true);
});

it('sorts by drain at max rank, the most first, then by name', () => {
  const drains = pick({ order: 'drain' }).map(({ mod }) => drainAt(mod, maxRankOf(mod)));
  expect(drains).toEqual([...drains].sort((a, b) => b - a));
  expect(drains[0]).toBeGreaterThan(drains.at(-1) ?? 0);
});
