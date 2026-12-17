import { createElement } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { Module } from '@abacus/data/schema/module';
import type { ShardColour } from '@abacus/data/schema/shard';

import type { Option } from '@/ui/options';

import { ShardGem } from './ShardGem/ShardGem';
import { shardTextOf } from './shardText';

/** Which shards the list shows: it shows one strength at a time (ABA-555). */
export type Strength = 'normal' | 'tauforged';

export const STRENGTHS = [
  { id: 'normal', label: 'Normal' },
  { id: 'tauforged', label: 'Tauforged' },
] as const;

/** An Archon Shard, its colour known. */
export type Shard = Module & { readonly shard: NonNullable<Module['shard']> };

const isShard = (module: Module): module is Shard =>
  module.kind === 'shard' && module.shard !== undefined;

export const shardsOf = (library: Library): readonly Shard[] =>
  [...library.modules.values()].filter(isShard);

export const strengthOf = ({ shard }: Shard): Strength =>
  shard.tauforged === true ? 'tauforged' : 'normal';

/** The list opens on the slot's shard's strength, another slot's for an empty one, or Tauforged. */
export const startingStrength = (shard: Shard | undefined, others: readonly Shard[]): Strength => {
  const first = shard ?? others[0];
  return first === undefined ? 'tauforged' : strengthOf(first);
};

export const colourName = (colour: ShardColour) =>
  `${colour.charAt(0).toUpperCase()}${colour.slice(1)}`;

const reaches = ({ effects }: Module) => effects.length > 0;

/** "tau" or "tauforged": the switch's word, which mustn't empty the list of normal shards. */
const isStrengthWord = (word: string) => word.length >= 3 && 'tauforged'.startsWith(word);

/** Every word in its name or its description's first line: Violet's others name other colours. */
const isFound = ({ name, description = [] }: Module, words: readonly string[]) => {
  const text = `${name} ${description[0] ?? ''}`.toLowerCase();
  return words.every((word) => text.includes(word));
};

/** Colours with a bonus that reaches a weapon first, then by colour; in each, those bonuses first. */
const orderOf = (shard: Shard, reaching: ReadonlySet<ShardColour>) =>
  [reaching.has(shard.shard.colour) ? 0 : 1, shard.shard.colour, reaches(shard) ? 0 : 1, shard.name]
    .join(' ')
    .toLowerCase();

/** Its bonus, its colour its section and its value at its row's end; muted where it reaches none. */
const optionOf = (shard: Shard): Option => {
  const { colour } = shard.shard;
  const { value } = shardTextOf(shard);
  return {
    id: shard.id,
    label: shard.name.slice(shard.name.indexOf(': ') + 2),
    name: shard.name,
    section: colourName(colour),
    icon: createElement(ShardGem, { colour, isTauforged: strengthOf(shard) === 'tauforged' }),
    ...(value !== undefined && { detail: value }),
    ...(!reaches(shard) && { isMuted: true }),
  };
};

/** The shards of a strength with every word searched, under their colours (ABA-555). */
export const shardOptionsOf = (
  shards: readonly Shard[],
  strength: Strength,
  search: string,
): readonly Option[] => {
  const words = search
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== '' && !isStrengthWord(word));
  const reaching = new Set(shards.filter(reaches).map(({ shard }) => shard.colour));
  return shards
    .filter((shard) => strengthOf(shard) === strength && isFound(shard, words))
    .map((shard) => ({ shard, order: orderOf(shard, reaching) }))
    .sort((a, b) => a.order.localeCompare(b.order))
    .map(({ shard }) => optionOf(shard));
};
