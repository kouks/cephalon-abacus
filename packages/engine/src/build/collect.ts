import type { Effect } from '@abacus/data/schema/effect';

import type { CollectedEffect, Source } from './types';

/**
 * A module's share at its rank, or an effect's own (`perRank`), its caster's strength, and what its
 * set multiplies it by (§13).
 */
export type Scale = {
  readonly share: number;
  readonly strength: number;
  readonly rank?: number;
  readonly boost?: number;
};

export const NONE: Scale = { share: 1, strength: 1 };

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

/** A source's effects at its scale. */
export const collect = ({ id, name }: Source, effects: readonly Effect[], scale: Scale) =>
  effects.map(({ value, perRank, ...effect }): CollectedEffect => {
    const { share, strength, rank = 0, boost = 1 } = scale;
    const { value: amount, times = [], ...shape } = typeof value === 'object' ? value : { value };
    const scaled = strengthIn(shape, times.includes('abilityStrength') ? strength : undefined);
    return {
      ...effect,
      source: { id, name },
      value: amount * (perRank?.[rank] ?? share) * boost * scaled.factor,
      times: times.filter((each) => each !== 'abilityStrength'),
      ...scaled.rest,
    };
  });
