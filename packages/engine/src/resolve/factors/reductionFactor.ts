import type { DamageType } from '@abacus/data/schema/damageType';

import { aggregate, totalOf } from '@/build/aggregate';
import type { BucketTotals } from '@/build/totalBuckets';
import type { Contribution } from '@/build/types';
import type { Factor } from '@/trace/hitTrace';

import { factor } from './factor';

/**
 * What the enemy takes more or less of (BIBLE §10): Eximus auras and mission binds, and damage
 * vulnerability. MULTIPLY ones multiply; STACKING_MULTIPLY ones, the Damage Vulnerability page's
 * additive group (Petrify, Containment Wall), add up with each other first.
 */
export const DAMAGE_TAKEN = 'enemy.damage';

/** The same, for one damage type alone: Magus Accelerant's Heat, The Vast Untime's Void. */
const DAMAGE_TAKEN_BY_TYPE = 'enemy.damageByType';

/** An enemy's own damage reduction, as a contribution: the Summulyst's innate 30% (T-93). */
const innateOf = (reduction: number): Contribution => ({
  source: { id: 'innate', name: 'Innate damage reduction' },
  bucket: DAMAGE_TAKEN,
  op: 'MULTIPLY',
  value: -reduction,
});

const typedOf = (totals: BucketTotals, type: DamageType | undefined) =>
  type === undefined ? [] : (totals.get(`${DAMAGE_TAKEN_BY_TYPE}.${type}`)?.contributions ?? []);

/**
 * (1 + Σ STACKING_MULTIPLY) × Π (1 + MULTIPLY) of what the enemy takes, with a type's own where one is
 * given, and its own damage reduction. It comes after the least of 1 that armor leaves each type, so
 * it has no least of its own.
 */
export const reductionFactor = (totals: BucketTotals, reduction = 0, type?: DamageType): Factor => {
  const taken = [...(totals.get(DAMAGE_TAKEN)?.contributions ?? []), ...typedOf(totals, type)];
  const innate = reduction === 0 ? [] : [innateOf(reduction)];
  const value = aggregate(totalOf(DAMAGE_TAKEN, taken, {}), 1) * (1 - reduction);
  const contributions = [...taken, ...innate];
  return contributions.length === 0
    ? factor('reduction', 1)
    : factor('reduction', value, contributions);
};

/** The factor for every type of a hit, or one for each type where one is taken more or less of. */
export const reductionFactors = (
  totals: BucketTotals,
  types: readonly DamageType[],
  reduction = 0,
): readonly Factor[] =>
  types.some((type) => typedOf(totals, type).length > 0)
    ? types.map((type) => ({ ...reductionFactor(totals, reduction, type), type }))
    : [reductionFactor(totals, reduction)];

/** What every type takes, from a hit's reduction factors: none of one type's own. */
export const takenByAll = (factors: readonly Factor[]): number => {
  const first = factors.find(({ name }) => name === 'reduction');
  if (first === undefined) return 1;
  const all = first.effects.filter(({ bucket }) => bucket === DAMAGE_TAKEN);
  const isTyped = all.length < first.effects.length;
  return isTyped ? aggregate(totalOf(DAMAGE_TAKEN, all, {}), 1) : first.value;
};
