import { describe, expect, it } from 'vitest';

import type { Op } from '@abacus/data/schema/effect';

import { totalOf } from '@/build/aggregate';
import type { Contribution } from '@/build/types';

import { reductionFactor, reductionFactors, takenByAll } from './reductionFactor';

type Taken = { readonly bucket?: string; readonly op: Op; readonly value: number };

const taken = (id: string, { bucket = 'enemy.damage', op, value }: Taken): Contribution => ({
  source: { id, name: id },
  bucket,
  op,
  value,
});

const totalsOf = (contributions: readonly Contribution[]) => {
  const buckets = new Set(contributions.map(({ bucket }) => bucket));
  return new Map(
    [...buckets].map((bucket) => [
      bucket,
      totalOf(
        bucket,
        contributions.filter((entry) => entry.bucket === bucket),
        {},
      ),
    ]),
  );
};

const petrify = taken('petrify', { op: 'STACKING_MULTIPLY', value: 0.5 });
const wall = taken('containment-wall', { op: 'STACKING_MULTIPLY', value: 0.25 });
const prime = taken('molecular-prime', { op: 'MULTIPLY', value: 1 });
const accelerant = taken('magus-accelerant', {
  bucket: 'enemy.damageByType.heat',
  op: 'STACKING_MULTIPLY',
  value: 0.65,
});

describe('damage vulnerability (the wiki’s Damage Vulnerability page, ABA-349)', () => {
  it('multiplies, but its additive group adds up first: (1 + 50% + 25%) × (1 + 100%)', () => {
    const factor = reductionFactor(totalsOf([petrify, wall, prime]));
    expect(factor.value).toBeCloseTo(1.75 * 2, 12);
    expect(factor.effects.map(({ source }) => source.id)).toEqual([
      'petrify',
      'containment-wall',
      'molecular-prime',
    ]);
  });

  it('is one factor for every type while none is for one type alone', () => {
    const factors = reductionFactors(totalsOf([petrify]), ['slash', 'heat']);
    expect(factors).toHaveLength(1);
    expect(factors[0]?.type).toBeUndefined();
  });

  it('joins a type’s own to the additive group for that type alone: Magus Accelerant’s Heat', () => {
    const totals = totalsOf([petrify, accelerant, prime]);
    const factors = reductionFactors(totals, ['slash', 'heat']);
    const of = (type: string) => factors.find((entry) => entry.type === type)?.value;
    expect(of('slash')).toBeCloseTo(1.5 * 2, 12);
    expect(of('heat')).toBeCloseTo((1 + 0.5 + 0.65) * 2, 12);
    expect(reductionFactor(totals, 0, 'heat').value).toBeCloseTo(2.15 * 2, 12);
  });

  it('tells what every type takes, without a type’s own, for effective health', () => {
    const factors = reductionFactors(totalsOf([petrify, accelerant, prime]), ['heat'], 0.3);
    expect(factors[0]?.value).toBeCloseTo(2.15 * 2 * 0.7, 12);
    expect(takenByAll(factors)).toBeCloseTo(1.5 * 2 * 0.7, 12);
    expect(takenByAll([])).toBe(1);
  });

  it('keeps the enemy’s own damage reduction beside it', () => {
    const factor = reductionFactor(totalsOf([prime]), 0.3);
    expect(factor.value).toBeCloseTo(2 * 0.7, 12);
    expect(factor.effects.map(({ source }) => source.id)).toEqual(['molecular-prime', 'innate']);
  });
});
