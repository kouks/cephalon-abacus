import type { Effect, Variable } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';

import type { CollectedEffect, Source } from './types';

/** The build's Archon Shards by colour. */
export type Shards = ReadonlyMap<string, number>;

/**
 * A module's share at its rank, or an effect's own (`perRank`), its caster's strength, what its set
 * multiplies it by (§13), and the build's shards, which `shardsOf:<colour>` counts.
 */
export type Scale = {
  readonly share: number;
  readonly strength: number;
  /** The build's ability range, for a value that names it (Seek's punch through, ABA-606). */
  readonly range?: number;
  /** The build's ability duration, the same way (Redline, T-121). */
  readonly duration?: number;
  readonly rank?: number;
  readonly boost?: number;
  readonly shards?: Shards;
};

export const NONE: Scale = { share: 1, strength: 1 };

const SHARDS = 'shardsOf:';

/** How many of the build's shards are of each colour. */
export const shardsIn = (modules: readonly Module[]): Shards => {
  const counts = new Map<string, number>();
  for (const { shard } of modules)
    if (shard !== undefined) counts.set(shard.colour, (counts.get(shard.colour) ?? 0) + 1);
  return counts;
};

/**
 * The shards a value counts: Violet's Electricity, more for each Crimson, Azure or Violet (its page),
 * and the ability range or duration it takes: Seek's punch through (ABA-606), Redline (T-121).
 */
const countIn = (
  times: readonly Variable[],
  { shards = new Map(), range = 1, duration = 1 }: Scale,
) =>
  times.reduce((product, name) => {
    if (name === 'abilityRange') return product * range;
    if (name === 'abilityDuration') return product * duration;
    return name.startsWith(SHARDS)
      ? product * (shards.get(name.slice(SHARDS.length)) ?? 0)
      : product;
  }, 1);

type Shape = NonNullable<CollectedEffect['shape']>;

/**
 * What multiplies the value, and the shape: strength multiplies it, or, where the value has a shape,
 * is one of the variables the shape takes (Magnetize's x2 × strength, T-123).
 */
const strengthIn = (shape: Shape, strength: number | undefined) => {
  const shaped = Object.keys(shape).length > 0;
  if (strength === undefined) return { factor: 1, rest: shaped ? { shape } : {} };
  return shaped ? { factor: 1, rest: { shape, strength } } : { factor: strength, rest: {} };
};

/** What a fight reads: not ability strength, range, duration or shards, which the build fixes. */
const isRead = (name: Variable) => !name.startsWith('ability') && !name.startsWith(SHARDS);

/** A source's effects at its scale. */
export const collect = ({ id, name }: Source, effects: readonly Effect[], scale: Scale) =>
  effects.map(({ value, perRank, ...effect }): CollectedEffect => {
    const { share, strength, rank = 0, boost = 1 } = scale;
    const { value: amount, times = [], ...shape } = typeof value === 'object' ? value : { value };
    const scaled = strengthIn(shape, times.includes('abilityStrength') ? strength : undefined);
    const counted = countIn(times, scale);
    return {
      ...effect,
      source: { id, name },
      value: amount * (perRank?.[rank] ?? share) * boost * scaled.factor * counted,
      times: times.filter(isRead),
      ...scaled.rest,
    };
  });
