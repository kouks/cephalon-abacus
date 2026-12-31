import { totalOf } from '@/build/aggregate';
import type { BuiltAttack } from '@/build/buildAttack';
import type { Spawn } from '@/build/spawns';
import { unmodded } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';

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
 * The combo multiplies the weapon hit already (ABA-662). A flat one can't crit, as none of the weapon's
 * bonuses but faction changes it (Cascadia Empowered's page, Concealed Explosives').
 */
const flagsOf = ({ flags = [] }: BuiltAttack['attack'], { flat }: Spawn): typeof flags => [
  ...flags.filter((flag) => flag !== 'abilityCombo' && (flat === undefined || flag !== 'canCrit')),
  'noCombo',
];

/** Its type alone, or each type's share of it (Melee Afflictions'). */
const typesOf = (
  { damageType, shares }: Spawn,
  base: number,
): BuiltAttack['composition']['types'] =>
  new Map(
    [...(shares ?? new Map([[damageType, 1]]))].flatMap(([type, share]) =>
      type === 'weapon'
        ? []
        : [
            [
              type,
              {
                ...{ ratio: share, quantized: share, damage: base * share },
                ...{ effects: [], parts: [], steps: [] },
              },
            ],
          ],
    ),
  );

/** The procs it always has: those it forces, or its type's one. */
const forcedBy = ({ forced, procRule, status }: Spawn) =>
  forced ?? (procRule === 'always' && status !== undefined ? [{ status, count: 1 }] : []);

/** The hooks that add to its procs, which read those it forces as one of each. */
const hooksOf = ({ procHooks }: BuiltAttack, { forced }: Spawn): Pick<BuiltAttack, 'procHooks'> =>
  procHooks === undefined || forced === undefined
    ? {}
    : { procHooks: { ...procHooks, asOne: true } };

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
  const rolls = procRule === 'statusChance' && status !== undefined;
  return {
    ...built,
    attack: { ...built.attack, flags: flagsOf(built.attack, spawn), forcedProcs: forcedBy(spawn) },
    totals: unspent(built.totals, spawn),
    // The weapon hit has the stance's multipliers and the shot combo in it already.
    stance: undefined,
    sniperCombo: undefined,
    composition: {
      moddedBase: unmodded(base),
      damage: unmodded(base),
      types: typesOf(spawn, base),
      physical: new Map(),
      elements: [],
      procWeights: new Map(rolls ? [[type, 1]] : []),
      procStatuses: new Map(status === undefined ? [] : [[type, status]]),
    },
    spawns: [],
    ...hooksOf(built, spawn),
  };
};
