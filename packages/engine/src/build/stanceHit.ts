import type { Attack } from '@abacus/data/schema/attack';
import type { StanceHit } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Factor } from '@/trace/hitTrace';

import type { Contribution, Source } from './types';

const PHYSICAL = ['impact', 'puncture', 'slash'] as const;

/** The attack a hit is: the weapon's slam attack for a slam, or the firing mode's. */
const baseOf = (attack: Attack, hit: StanceHit, weapon: Weapon) => {
  const slam = hit.kind === 'slam' ? weapon.melee?.slam : undefined;
  return weapon.attacks.find(({ id }) => id === slam) ?? attack;
};

/**
 * A stance hit as an attack (BIBLE §12): the firing mode's, or for a slam the weapon's slam attack,
 * "the area-of-effect component of the melee slam attack" (the wiki's Module:Stances/data), which
 * T-16 read at 600 Impact or less with falloff. It lands as many times as the stance says, with the
 * attack's forced procs and its own, and each time adds its multiplier, rounded, in combo points
 * (the wiki's calcTotalComboGain), but a slam adds none (T-16).
 */
export const stanceAttackOf = (attack: Attack, hit: StanceHit, weapon: Weapon): Attack => {
  const base = baseOf(attack, hit, weapon);
  return {
    ...base,
    multishot: base.multishot * hit.count,
    forcedProcs: [...(base.forcedProcs ?? []), ...(hit.forcedProcs ?? [])],
    comboPoints: base === attack ? Math.round(hit.multiplier) : 0,
  };
};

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
