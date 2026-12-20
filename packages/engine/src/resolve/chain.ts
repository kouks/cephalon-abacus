import type { BuiltAttack } from '@/build/buildAttack';
import { isAbilityCombo, isHeavy } from '@/build/combo';
import { stanceFactors } from '@/build/stanceHit';
import type { ModdedStat } from '@/build/stats/moddedStat';
import type { Factor } from '@/trace/hitTrace';

import { adaptationFactors } from './adaptation';
import type { HitCrit } from './crit/hitCrit';
import { amplifierFactor, overguardFactors } from './factors/amplifierFactor';
import { bodyPartFactor } from './factors/bodyPartFactor';
import { factionFactor, finalFactors } from './factors/bonusFactors';
import { effectsOf, factor } from './factors/factor';
import { falloffFactor } from './factors/falloffFactor';
import { landingFactor } from './factors/landingFactor';
import type { Met } from './factors/layerFactors';
import { mergesMultishot } from './merged';
import { layerFactors } from './factors/layerFactors';
import { radialFalloffFactor } from './factors/radialFalloffFactor';
import { rangeFactor } from './factors/rangeFactor';
import { damageFactors, vulnerabilityFactors } from './factors/typeFactors';
import type { Target, TargetPart } from './target';

/** Where a hit lands: on what part of what target, from how far, and how far off. */
export type Landing = {
  readonly target: Target;
  readonly part: TargetPart;
  /** Metres to the target. */
  readonly distance: number;
  /** How far the shot goes that sets this attack off. Absent: the attack is the shot. */
  readonly reach?: ModdedStat | undefined;
  /** Metres from the target that the shot lands. Absent: it hits. */
  readonly missBy?: number | undefined;
  /** How far a beam has ramped up. Absent: all the way, as the closed form has it. */
  readonly ramp?: number | undefined;
  /** How many pellets a merged hit sums (BIBLE §6). Absent: one. */
  readonly multishot?: number | undefined;
  /**
   * How much of it reaches an enemy past its target: follow-through's share of a swing, or a beam
   * chain's (BIBLE §18). Absent: all of it.
   */
  readonly passed?: Factor | undefined;
  /**
   * How much of it lands in expected value: it wears the enemy's layers down by as much of itself,
   * and shows all of it (BIBLE §18). Absent: all of it.
   */
  readonly landed?: number | undefined;
};

const critFactors = ({ chance, multiplier, raised, boosted, critOnly, expected }: HitCrit) => [
  factor('crit', critOnly, effectsOf([...chance.totals, ...multiplier.totals, ...raised])),
  ...(boosted.length === 0 ? [] : [factor('attrition', expected / critOnly, effectsOf(boosted))]),
];

/**
 * A heavy attack deals × the combo multiplier it is at (the wiki's Melee page), but one marked
 * `noCombo` (ABA-471), and so does a stance's slam hit, which doesn't spend it (T-79: 300, 900 and
 * 1,703 at 1x, 3x and 6x) and an ability's cast with a combo counter (ABA-539).
 */
const isMultiplied = ({ attack, stance }: BuiltAttack) =>
  (isHeavy(attack) && attack.flags?.includes('noCombo') !== true) ||
  isAbilityCombo(attack) ||
  stance?.kind === 'slam';

const comboFactors = (built: BuiltAttack) =>
  isMultiplied(built) && built.combo !== undefined ? [factor('combo', built.combo)] : [];

/** A sniper rifle's shot combo multiplies every hit while aiming, its explosions too (BIBLE §4). */
const sniperFactors = ({ sniperCombo }: BuiltAttack) =>
  sniperCombo === undefined ? [] : [factor('sniperCombo', sniperCombo)];

/** How much of a hit reaches an enemy past its target, where it is less than all (BIBLE §18). */
const passedFactors = (passed: Factor | undefined) => (passed === undefined ? [] : [passed]);

/** The direct-damage chain, in the order of BIBLE §3, up to the least of 1 that armor leaves. */
export const chainOf = (
  built: BuiltAttack,
  {
    target,
    part,
    distance,
    reach = built.stats.range,
    missBy = 0,
    ramp = 1,
    multishot = 1,
    passed,
  }: Landing,
  { crit, met }: { readonly crit: HitCrit; readonly met: Met | undefined },
): readonly Factor[] => [
  ...damageFactors(built.composition),
  factionFactor(built.totals, target),
  ...finalFactors(built.totals),
  ...comboFactors(built),
  ...sniperFactors(built),
  ...stanceFactors(built.stance, built.attack, distance),
  ...critFactors(crit),
  bodyPartFactor(built.totals, part),
  rangeFactor(reach, distance),
  falloffFactor(built, distance),
  ...(built.attack.beam === undefined ? [] : [factor('ramp', ramp)]),
  ...(mergesMultishot(built.attack) ? [factor('multishot', multishot)] : []),
  ...passedFactors(passed),
  landingFactor(built, missBy),
  radialFalloffFactor(built, missBy),
  ...vulnerabilityFactors(built.composition.types.keys(), target, met),
  ...adaptationFactors(built.composition.types.keys(), met?.defence.adaptation),
  ...layerFactors(built.composition.types.keys(), met),
  amplifierFactor(built.totals, met),
  ...overguardFactors(built.totals, met),
];
