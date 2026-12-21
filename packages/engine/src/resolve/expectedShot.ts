import type { DamageType } from '@abacus/data/schema/damageType';
import type { BodyPart } from '@abacus/data/schema/effect';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { BuiltAttack } from '@/build/buildAttack';
import type { AttackStats } from '@/build/stats/attackStats';
import type { ModdedStat } from '@/build/stats/moddedStat';

import type { TierDealt } from './dealtOnLayers';
import { dealtOnLayers } from './dealtOnLayers';
import type { Defence } from './defence';
import { dotDamageOf } from './dot/dotDamage';
import type { Extra } from './extras';
import { extrasOf } from './extras';
import type { PulseResult, PulseStack } from './dot/pulsesOf';
import { carriedBy, pulsesOf } from './dot/pulsesOf';

import type { HitResult } from './resolveHit';
import { countsPicked, mergesMultishot } from './merged';
import { partsHit } from './partsHit';
import { resolveHit } from './resolveHit';
import { EXPECTED_ROLLER } from './roller';
import type { Target } from './target';

/** One shot on average: its pellets, and where they land. */
export type ExpectedShot = {
  readonly stats: AttackStats;
  /** Its pellets: its multishot, or 1 for a beam's, whose pellets merge into one hit (BIBLE §6). */
  readonly pellets: number;
  /**
   * One pellet on each part aimed at, how many of the pellets hit it, and what one of each crit tier
   * shows and applies on the enemy's layers as they are (empty without a defence). A beam's merged
   * hit comes once for each count of pellets it can sum, as likely as each.
   */
  readonly hits: readonly {
    readonly share: number;
    readonly hit: HitResult;
    readonly dealt: readonly TierDealt[];
    /** The pulses of the DoT stacks on the enemy, with this hit's seed (empty without a defence). */
    readonly pulses: readonly PulseResult[];
    /** The extra hits it makes, each on the enemy as it is (BIBLE §13). */
    readonly extras: readonly Extra[];
  }[];
  readonly perType: ReadonlyMap<DamageType, number>;
  readonly total: number;
  /** What its procs deal over time, apart from the total (BIBLE §8). */
  readonly dot: number;
};

type Shot = {
  /** Builds the attack for a part that counts as these. */
  readonly buildFor: (bodyParts: readonly BodyPart[]) => BuiltAttack;
  readonly target: Target;
  readonly aim: Scenario['aim'];
  readonly distance: number;
  readonly reach?: ModdedStat | undefined;
  readonly defence?: Defence | undefined;
  /** The DoT stacks on the enemy. Absent: none. */
  readonly dots?: readonly PulseStack[] | undefined;
};

/** Each hit and the extra hits it makes, with how many of the shot's pellets hit as it does. */
const allOf = (hits: ExpectedShot['hits']) =>
  hits.flatMap(({ share, hit, extras }) => [
    { share, hit },
    ...extras.map((extra) => ({ share: share * extra.count, hit: extra.hit })),
  ]);

const addUp = (hits: ExpectedShot['hits'], pellets: number) => {
  const perType = new Map<DamageType, number>();
  for (const { share, hit } of allOf(hits)) {
    for (const [type, damage] of hit.perType) {
      perType.set(type, (perType.get(type) ?? 0) + pellets * share * damage);
    }
  }
  return perType;
};

export const expectedShot = (shot: Shot): ExpectedShot => {
  const { target, distance, reach, buildFor, defence, dots = [] } = shot;
  const built = buildFor([]);
  const { stats } = built;
  const pellets = mergesMultishot(built.attack) ? 1 : Math.max(stats.multishot.value, 0);
  const counts = [...countsPicked(built, EXPECTED_ROLLER, 1)];
  const onHead = () => buildFor(['head']);
  const hits = partsHit(built.attack, { ...shot, onHead }).flatMap(({ part, share, missBy }) =>
    counts.map(([multishot, likely]) => {
      const at = { target, part, distance, reach, missBy, multishot };
      const built = buildFor(part.bodyParts);
      const dealt = defence === undefined ? [] : dealtOnLayers(built, at, defence);
      const hit = resolveHit(built, { ...at, defence });
      const pulses = defence === undefined ? [] : pulsesOf(built, { hit, at, defence }, dots);
      const carried =
        defence === undefined || built.procHooks === undefined || dots.length === 0
          ? {}
          : { carried: carriedBy(built, { hit, at, defence }, dots) };
      const extras = extrasOf({ ...built, ...carried }, { hit, at, defence });
      return { share: share * likely, hit, dealt, pulses, extras };
    }),
  );
  const perType = addUp(hits, pellets);
  const total = [...perType.values()].reduce((sum, damage) => sum + damage, 0);
  const dot = allOf(hits).reduce(
    (sum, { share, hit }) => sum + pellets * share * dotDamageOf(hit.trace),
    0,
  );
  return { stats, pellets, hits, perType, total, dot };
};
