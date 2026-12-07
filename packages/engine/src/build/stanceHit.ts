import type { Attack } from '@abacus/data/schema/attack';
import type { StanceHit } from '@abacus/data/schema/stance';

import type { Factor } from '@/trace/hitTrace';

import type { Contribution, Source } from './types';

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

/**
 * Its physical multipliers (Slash × 1.25) as bonuses to its types, which multiply with physical mods
 * before quantization and before Phoenix Talons spreads: the stanceless Heat Dagger's first swing,
 * Puncture × 2, shows 348 and 419 (T-15), and the stanceless Gram Prime's Slash × 1.25 shows 1,068
 * on Overguard (ABA-119). So its procs weigh them too, through the quantized shares (T-14).
 */
export const stanceBonuses = (
  hit: StanceHit | undefined,
  source: Source,
): readonly Contribution[] =>
  PHYSICAL.flatMap((type) => {
    const value = hit?.physical?.[type];
    if (value === undefined) return [];
    return [{ source, bucket: `damage.ips.${type}`, op: 'MULTIPLY' as const, value: value - 1 }];
  });

/** A stance hit's multiplier (BIBLE §12). */
export const stanceFactors = (hit: StanceHit | undefined): readonly Factor[] =>
  hit === undefined ? [] : [{ name: 'stance', value: hit.multiplier, effects: [] }];
