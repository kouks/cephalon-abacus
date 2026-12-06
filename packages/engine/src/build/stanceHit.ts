import type { Attack } from '@abacus/data/schema/attack';
import type { StanceHit } from '@abacus/data/schema/stance';

import type { Assumptions } from '@/assumptions';
import type { Factor } from '@/trace/hitTrace';

import type { Composition } from './composition/composeDamage';

const PHYSICAL = ['impact', 'puncture', 'slash'] as const;

/**
 * A stance hit as the firing mode's attack (BIBLE §12): it lands as many times as the stance says,
 * with the attack's forced procs and its own, and each time adds its multiplier, rounded, in combo
 * points (the wiki's calcTotalComboGain).
 */
export const stanceAttackOf = (attack: Attack, hit: StanceHit): Attack => ({
  ...attack,
  multishot: attack.multishot * hit.count,
  forcedProcs: [...(attack.forcedProcs ?? []), ...(hit.forcedProcs ?? [])],
  comboPoints: Math.round(hit.multiplier),
});

/** Its physical multipliers on the types it deals: Slash × 1.25. */
const physicalOf = ({ physical = {} }: StanceHit, composition: Composition) =>
  PHYSICAL.flatMap((type) => {
    const value = physical[type];
    return value === undefined || !composition.types.has(type) ? [] : [{ type, value }];
  });

/** Its procs weigh its physical multipliers too, if `stancePhysicalInProcWeights` (T-69). */
export const weighedFor = (
  composition: Composition,
  hit: StanceHit | undefined,
  { stancePhysicalInProcWeights }: Pick<Assumptions, 'stancePhysicalInProcWeights'>,
): Composition => {
  if (hit === undefined || !stancePhysicalInProcWeights) return composition;
  const procWeights = new Map(composition.procWeights);
  for (const { type, value } of physicalOf(hit, composition)) {
    const weight = procWeights.get(type);
    if (weight !== undefined) procWeights.set(type, weight * value);
  }
  return { ...composition, procWeights };
};

/** A stance hit's multiplier, and its physical multipliers on those of its types (BIBLE §12). */
export const stanceFactors = (
  hit: StanceHit | undefined,
  composition: Composition,
): readonly Factor[] =>
  hit === undefined
    ? []
    : [
        { name: 'stance', value: hit.multiplier, effects: [] },
        ...physicalOf(hit, composition).map(({ type, value }): Factor => ({
          name: 'stancePhysical',
          type,
          value,
          effects: [],
        })),
      ];
