import { totalOf } from '@/build/aggregate';
import type { BuiltAttack } from '@/build/buildAttack';
import type { Spawn } from '@/build/spawns';
import { unmodded } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';
import type { Factor, FactorName, HitTrace } from '@/trace/hitTrace';

import type { Landing } from './chain';
import { reachesTarget } from './factors/rangeFactor';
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

/** What the weapon hit has counted already, and an extra hit doesn't count again: a flat one has no faction. */
const isSpent = ({ factionRule, flat }: Spawn, bucket: string) =>
  bucket.startsWith('base.') ||
  bucket.startsWith('damage.final.') ||
  bucket === 'weakPoint.damage' ||
  bucket === 'headshot.damage' ||
  bucket === 'bodyshot.damage' ||
  (factionRule === 'once' && flat === undefined && bucket.startsWith('damage.faction.'));

const unspent = (totals: BucketTotals, spawn: Spawn): BucketTotals =>
  new Map(
    [...totals].map(([bucket, total]) => [
      bucket,
      isSpent(spawn, bucket) ? totalOf(bucket, [], total) : total,
    ]),
  );

/**
 * A flat one can't crit, as none of the weapon's bonuses but faction changes it (Cascadia Empowered's
 * page, Concealed Explosives').
 */
const flagsOf = ({ flags = [] }: BuiltAttack['attack'], { flat }: Spawn) =>
  flat === undefined ? flags : flags.filter((flag) => flag !== 'canCrit');

/**
 * An extra hit as an attack of its own (BIBLE §13): its type alone, on the weapon hit's damage times
 * its share, with faction once more and nothing else the weapon hit has counted. It procs as its rule
 * says, at the weapon's status chance, and makes no extra hits of its own. A copy of the hit (Melee
 * Duplicate) is the hit's attack again, faction once and all (the wiki's Extra Hit page).
 */
export const extraAttackOf = (built: BuiltAttack, spawn: Spawn, weaponHit: number): BuiltAttack => {
  const { damageType: type, status, procRule, pct, flat } = spawn;
  if (type === 'weapon') return { ...built, spawns: [] };
  const base = (flat ?? weaponHit) * pct;
  const forced = procRule === 'always' && status !== undefined ? [{ status, count: 1 }] : [];
  const rolls = procRule === 'statusChance' && status !== undefined;
  return {
    ...built,
    attack: { ...built.attack, flags: flagsOf(built.attack, spawn), forcedProcs: forced },
    totals: unspent(built.totals, spawn),
    // The weapon hit has the stance's multipliers in it already.
    stance: undefined,
    composition: {
      moddedBase: unmodded(base),
      damage: unmodded(base),
      types: new Map([
        [type, { ratio: 1, quantized: 1, damage: base, effects: [], parts: [], steps: [] }],
      ]),
      physical: new Map(),
      elements: [],
      procWeights: new Map(rolls ? [[type, 1]] : []),
      procStatuses: new Map(status === undefined ? [] : [[type, status]]),
    },
    spawns: [],
  };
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

/** The extra hits a hit can make: none where it doesn't get to the target. */
export const spawnsOf = (
  { spawns }: Pick<BuiltAttack, 'spawns'>,
  { trace }: Pick<HitResult, 'trace'>,
): readonly Spawn[] => (reachesTarget(trace.factors) ? spawns : []);

/** How likely a hit is to be a yellow crit, the only kind Melee Duplicate copies (the wiki, T-67). */
export const yellowShareOf = ({ tiers }: Pick<HitResult, 'tiers'>): number =>
  tiers.reduce((sum, { tier, chance }) => (tier === 1 ? sum + chance : sum), 0);

/** How many procs of a status a hit inflicts: a share in expected value. */
export const procsOf = ({ trace }: Pick<HitResult, 'trace'>, status: string): number =>
  trace.procs.reduce((sum, each) => (each.status === status ? sum + each.count : sum), 0);
