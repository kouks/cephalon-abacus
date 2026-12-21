import type { Attack } from '@abacus/data/schema/attack';
import type { StanceHit } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Contribution, Source } from './types';

/** A stance's hit as a swing lands it. */
export type SwungHit = StanceHit & {
  /** It sets off what the normal attack does, as a swing's first may (ABA-482). */
  readonly setsOff?: true;
  /** Its swing has hits of its own besides, so Condition Overload's bonus takes no multiplier. */
  readonly besideOthers?: true;
};

/** Whether a hit is the weapon's sweep, not its slam, a wave or an attack the combo names. */
const isSweep = ({ kind, attack }: StanceHit) =>
  attack === undefined && kind !== 'slam' && kind !== 'ranged';

/**
 * A swing's hits, marked where the wiki lists two or more for it, slams and waves aside: "inputs with
 * multiple hits", whose stance multiplier Condition Overload's bonus skips (T-104, BIBLE §12). A hit
 * that lands twice alone is one, as the Condition Overload (Mechanic) page's table has it.
 */
export const swungTogether = (hits: readonly StanceHit[]): readonly SwungHit[] =>
  hits.filter(isSweep).length < 2
    ? hits
    : hits.map((hit) => (isSweep(hit) ? { ...hit, besideOthers: true } : hit));

const PHYSICAL = ['impact', 'puncture', 'slash'] as const;

/** A slam attack deals 2x weapon damage (the wiki's Melee page), and a stance's 100% slam 1x (T-79). */
const SLAM_SHARE = 0.5;

const halved = (damage: Attack['damage']) =>
  Object.fromEntries(Object.entries(damage).map(([type, value]) => [type, value * SLAM_SHARE]));

/**
 * The attack a hit is: the one it names (ABA-448), the weapon's slam or ranged attack for a slam or a
 * wave, or the firing mode's.
 */
const baseOf = (attack: Attack, hit: StanceHit, weapon: Weapon) => {
  const key = hit.kind === 'slam' || hit.kind === 'ranged' ? hit.kind : undefined;
  const id = hit.attack ?? (key === undefined ? undefined : weapon.melee?.[key]);
  return weapon.attacks.find((each) => each.id === id) ?? attack;
};

/** Whether a hit is the weapon's slam attack, at its 2x halved (T-79), not one a combo names. */
const isWeaponSlam = (hit: StanceHit) => hit.kind === 'slam' && hit.attack === undefined;

/**
 * A hit's combo points (the wiki's calcTotalComboGain): its multiplier, rounded, but the weapon's
 * slam adds none (T-16), and a wave or a hit's own attack its attack's own, 1 for a wave (T-64:
 * Exalted Blade's 300% swing and its 300% wave add 4 together) and none for a slam.
 */
const pointsOf = (attack: Attack, base: Attack, hit: StanceHit) => {
  if (base === attack) return Math.round(hit.multiplier);
  if (isWeaponSlam(hit)) return 0;
  return base.comboPoints ?? (hit.kind === 'ranged' ? 1 : 0);
};

/** A slam's flags, with the one that keeps bonuses to base damage off it (T-103). */
const slamFlags = ({ flags = [] }: Attack, { kind }: StanceHit): Pick<Attack, 'flags'> =>
  kind === 'slam' ? { flags: [...flags, 'stanceSlam'] } : {};

/**
 * A stance hit as an attack (BIBLE §12): the firing mode's, for a slam the weapon's slam attack at
 * the weapon's damage, "the area-of-effect component of the melee slam attack" (the wiki's
 * Module:Stances/data), which T-79 read at 300 Impact or less on Gram Prime at 1x, and for a ranged
 * hit the weapon's wave or a gunblade's shot (ABA-470). No bonus to base damage reaches a slam: T-103
 * read the same 300 with Primed Pressure Point, and the Korumm's and Azothane's pages say so of theirs. It lands as many times as the stance says,
 * with the attack's forced procs and its own, and sets off nothing: what the firing mode sets off,
 * Exalted Blade's wave, is the stance's other hits. One that `setsOff` does: Hate's spectral blade.
 */
export const stanceAttackOf = (attack: Attack, hit: SwungHit, weapon: Weapon): Attack => {
  const base = baseOf(attack, hit, weapon);
  return {
    ...base,
    ...(isWeaponSlam(hit) && base !== attack && { damage: halved(base.damage) }),
    ...slamFlags(base, hit),
    multishot: base.multishot * hit.count,
    forcedProcs: [...(base.forcedProcs ?? []), ...(hit.forcedProcs ?? [])],
    comboPoints: pointsOf(attack, base, hit),
    linkedAttacks: hit.setsOff === true ? (attack.linkedAttacks ?? []) : [],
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
