import { expect, it } from 'vitest';

import { library } from '@/testing/library';

import { colourName, shardOptionsOf, shardsOf, startingStrength, strengthOf } from './shardOptions';

const SHARDS = shardsOf(library);

const shard = (id: string) => {
  const found = SHARDS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`No shard ${id}`);
  return found;
};

const idsFor = (search: string, strength: 'normal' | 'tauforged' = 'normal') =>
  shardOptionsOf(SHARDS, strength, search).map(({ id }) => id);

it('finds a colour by its name: "violet" lists the Violet shards, "crimson" no Violet one', () => {
  expect(idsFor('violet')).toEqual([
    'violet-shard-melee-critical-damage',
    'violet-shard-primary-electricity',
    'violet-shard-other',
  ]);
  // Violet's Electricity names Crimson on its second line, which the search leaves out.
  expect(idsFor('crimson').every((id) => id.startsWith('crimson-'))).toBe(true);
  expect(idsFor('crimson')).toHaveLength(4);
});

it('finds every word in any order, in the name or the first line: "crimson melee", "armor"', () => {
  expect(idsFor('crimson melee')).toEqual(['crimson-shard-melee-critical-damage']);
  expect(idsFor('MELEE crimson')).toEqual(['crimson-shard-melee-critical-damage']);
  expect(idsFor('armor')).toEqual(['azure-shard-other']);
  expect(idsFor('armor', 'tauforged')).toEqual(['tauforged-azure-shard-other']);
  expect(idsFor('zz')).toEqual([]);
});

it('takes "tau" and "tauforged" for the switch, so the normal list keeps its shards', () => {
  expect(idsFor('tau')).toHaveLength(14);
  expect(idsFor('tauforged violet')).toHaveLength(3);
  expect(idsFor('tauforged violet', 'tauforged')).toHaveLength(3);
});

it('lists every shard in the library once, under its colour and in its strength', () => {
  const listed = (['normal', 'tauforged'] as const).flatMap((strength) =>
    shardOptionsOf(SHARDS, strength, '').map((option) => ({ option, strength })),
  );
  const shards = [...library.modules.values()].filter(({ kind }) => kind === 'shard');
  expect(listed.map(({ option }) => option.id).sort()).toEqual(shards.map(({ id }) => id).sort());
  for (const { option, strength } of listed) {
    const each = shard(option.id);
    expect(option.section).toBe(colourName(each.shard.colour));
    expect(strengthOf(each)).toBe(strength);
  }
});

it('puts the colours with a weapon bonus first, then the others; in each, those bonuses first', () => {
  const options = shardOptionsOf(SHARDS, 'tauforged', '');
  const sections = [...new Set(options.map(({ section }) => section))];
  expect(sections).toEqual(['Crimson', 'Emerald', 'Topaz', 'Violet', 'Amber', 'Azure']);
  const crimson = options.filter(({ section }) => section === 'Crimson');
  expect(crimson.map(({ label, detail, isMuted }) => [label, detail, isMuted])).toEqual([
    ['Melee Critical Damage', '+37.5%', undefined],
    ['Primary Status Chance', '+37.5%', undefined],
    ['Secondary Critical Chance', '+37.5%', undefined],
    ['Ability Strength or Duration', undefined, true],
  ]);
  expect(crimson[0]?.name).toBe('Tauforged Crimson: Melee Critical Damage');
});

it("opens on the slot's strength, then another slot's, then Tauforged", () => {
  const normal = shard('crimson-shard-melee-critical-damage');
  const tauforged = shard('tauforged-topaz-shard-heat-kill-critical-chance');
  expect(startingStrength(normal, [tauforged])).toBe('normal');
  expect(startingStrength(undefined, [normal, tauforged])).toBe('normal');
  expect(startingStrength(undefined, [tauforged, normal])).toBe('tauforged');
  expect(startingStrength(undefined, [])).toBe('tauforged');
});
