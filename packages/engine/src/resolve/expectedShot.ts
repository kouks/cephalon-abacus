import type { DamageType } from '@abacus/data/schema/damageType';
import type { BodyPart } from '@abacus/data/schema/effect';
import type { DotStack, Scenario } from '@abacus/data/schema/scenario';

import type { BuiltAttack } from '@/build/buildAttack';
import type { AttackStats } from '@/build/stats/attackStats';
import type { ModdedStat } from '@/build/stats/moddedStat';

import type { TierDealt } from './dealtOnLayers';
import { dealtOnLayers } from './dealtOnLayers';
import type { Defence } from './defence';
import { dotDamageOf } from './dot/dotDamage';
import type { PulseResult } from './dot/pulsesOf';
import { pulsesOf } from './dot/pulsesOf';

import type { HitResult } from './resolveHit';
import { resolveHit } from './resolveHit';
import type { Target } from './target';
import { partsHit } from './target';

/** One shot on average: its pellets, and where they land. */
export type ExpectedShot = {
  readonly stats: AttackStats;
  readonly pellets: number;
  /**
   * One pellet on each part aimed at, how many of the pellets hit it, and what one of each crit tier
   * shows and applies on the enemy's layers as they are (empty without a defence).
   */
  readonly hits: readonly {
    readonly share: number;
    readonly hit: HitResult;
    readonly dealt: readonly TierDealt[];
    /** The pulses of the DoT stacks on the enemy, with this hit's seed (empty without a defence). */
    readonly pulses: readonly PulseResult[];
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
  /** The DoT stacks on the enemy that tick on a pulse. Absent: none. */
  readonly dots?: readonly DotStack[] | undefined;
};

const addUp = (hits: ExpectedShot['hits'], pellets: number) => {
  const perType = new Map<DamageType, number>();
  for (const { share, hit } of hits) {
    for (const [type, damage] of hit.perType) {
      perType.set(type, (perType.get(type) ?? 0) + pellets * share * damage);
    }
  }
  return perType;
};

export const expectedShot = (shot: Shot): ExpectedShot => {
  const { target, distance, reach, aim, buildFor, defence, dots = [] } = shot;
  const built = buildFor([]);
  const { stats } = built;
  const pellets = Math.max(stats.multishot.value, 0);
  const hits = partsHit(built.attack, shot).map(({ part, share }) => {
    const at = { target, part, distance, reach, missBy: aim.missBy };
    const built = buildFor(part.bodyParts);
    const dealt = defence === undefined ? [] : dealtOnLayers(built, at, defence);
    const hit = resolveHit(built, { ...at, defence });
    const pulses = defence === undefined ? [] : pulsesOf(built, { hit, target, defence }, dots);
    return { share, hit, dealt, pulses };
  });
  const perType = addUp(hits, pellets);
  const total = [...perType.values()].reduce((sum, damage) => sum + damage, 0);
  const dot = hits.reduce(
    (sum, { share, hit }) => sum + pellets * share * dotDamageOf(hit.trace),
    0,
  );
  return { stats, pellets, hits, perType, total, dot };
};
