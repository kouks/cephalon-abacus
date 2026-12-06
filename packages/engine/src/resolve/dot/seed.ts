import type { Assumptions } from '@/assumptions';
import type { Factor, FactorName } from '@/trace/hitTrace';

/**
 * The factors of a hit that its procs keep (the wiki's Damage over Time page): the modded base,
 * a heavy attack's combo multiplier (the wiki's Melee page), a stance hit's multiplier, faction,
 * final multipliers, the body part, a beam's ramp, and falloff over distance and from an
 * explosion's centre. Not the type shares, which are quantized and carry the elemental and
 * physical mods, nor a stance hit's physical multipliers, which act as those, nor what the target
 * does to the hit. Range and landing are all or nothing: a hit that doesn't get to
 * the target inflicts no procs.
 */
const KEPT: ReadonlySet<FactorName> = new Set([
  'base',
  'multishot',
  'combo',
  'stance',
  'faction',
  'bodyPart',
  'falloff',
  'ramp',
  'radialFalloff',
]);

const isKept = ({ name }: Factor, { beamRampInSeeds }: Pick<Assumptions, 'beamRampInSeeds'>) =>
  (KEPT.has(name) || name.startsWith('final.')) && (beamRampInSeeds || name !== 'ramp');

/** A proc's seed before its crit tier: the product of the hit's factors it keeps (T-59: a beam's ramp). */
export const seedOf = (
  factors: readonly Factor[],
  assumptions: Pick<Assumptions, 'beamRampInSeeds'>,
): number =>
  factors
    .filter((each) => isKept(each, assumptions))
    .reduce((product, { value }) => product * value, 1);
