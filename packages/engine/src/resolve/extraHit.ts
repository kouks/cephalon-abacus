import type { Spawn } from '@/build/spawns';
import type { Factor, FactorName, HitTrace } from '@/trace/hitTrace';

import type { Landing } from './chain';
import type { HitResult } from './resolveHit';

/** The target's side of a hit, and its crit: what the weapon hit's damage leaves out. */
const NOT_THE_WEAPONS: ReadonlySet<FactorName> = new Set([
  'crit',
  'attrition',
  'vulnerability',
  'layer',
  'armor',
  'amplifier',
  'reduction',
  'least',
  'gate',
  'instanceCap',
]);

const productOf = (factors: readonly Factor[]) =>
  factors.reduce((product, { value }) => product * value, 1);

const weaponSideOf = (factors: readonly Factor[]) =>
  factors.filter(({ name }) => !NOT_THE_WEAPONS.has(name));

/**
 * A hit's damage as the weapon deals it, white (the wiki's Extra Hit page): each of its types with
 * every factor on the weapon's side, its elements, faction, body part and final multipliers among
 * them, and none of the target's.
 */
export const weaponHitOf = (factors: readonly Factor[]): number => {
  const weapons = weaponSideOf(factors);
  const types = new Set(weapons.flatMap(({ type }) => (type === undefined ? [] : [type])));
  return [...types].reduce(
    (sum, type) =>
      sum + productOf(weapons.filter((each) => each.type === undefined || each.type === type)),
    0,
  );
};

/**
 * The module that made an extra hit, and what its base is made of (ABA-418): the hit's factors on the
 * weapon's side, or a flat spawn's damage, and its share. A copy of the hit is the hit again.
 */
export const extraTraceOf = (
  { source, damageType, flat, pct }: Spawn,
  factors: readonly Factor[],
): Pick<HitTrace, 'extraOf' | 'extraBase'> => {
  if (damageType === 'weapon') return { extraOf: source };
  const made = flat === undefined ? { kept: weaponSideOf(factors) } : { kept: [], flat };
  return { extraOf: source, extraBase: { ...made, share: pct } };
};

/**
 * Where an extra hit lands: on the hit's target and part, with nothing on the weapon's side the hit
 * has counted already (its range, falloff, ramp, pellets and body part).
 */
export const extraLanding = ({
  target,
  part,
  landed,
}: Pick<Landing, 'target' | 'part' | 'landed'>): Landing => ({
  target,
  part: { ...part, multiplier: 1 },
  distance: 0,
  missBy: 0,
  landed,
});

/** Where a spawn's extra hit lands: a copy of the hit where the hit did, with all it counted. */
export const landingOf = ({ damageType }: Spawn, at: Landing): Landing =>
  damageType === 'weapon' ? at : extraLanding(at);

/** How likely a hit is to be a yellow crit, the only kind Melee Duplicate copies (the wiki, T-67). */
export const yellowShareOf = ({ tiers }: Pick<HitResult, 'tiers'>): number =>
  tiers.reduce((sum, { tier, chance }) => (tier === 1 ? sum + chance : sum), 0);

/** How many procs of a status a hit inflicts: a share in expected value. */
export const procsOf = ({ trace }: Pick<HitResult, 'trace'>, status: string): number =>
  trace.procs.reduce((sum, each) => (each.status === status ? sum + each.count : sum), 0);
