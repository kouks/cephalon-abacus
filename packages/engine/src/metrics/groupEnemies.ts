import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Role } from '@abacus/data/schema/enemy';
import type { Scenario } from '@abacus/data/schema/scenario';

import { enemyStats } from '@/enemy/scaleEnemy';
import type { Point } from '@/group/formations';
import type { Fought } from '@/timeline/fight';
import type { Foe } from '@/timeline/foe';
import type { Blow, FoeRecord, GroupRecord, Targeted } from '@/timeline/groupRecord';
import type { Series } from '@/timeline/series';
import { seriesOf } from '@/timeline/series';
import { NO_STATUSES } from '@/timeline/statuses';

import { effectiveHealth } from './effectiveHealth';
import { layersOf, type Step } from './steps';
import type { Summary } from './summary';
import { summaryOf } from './summary';
import { tallyOf } from './tally';

/** One enemy of a group fight, as the fight shown went (BIBLE §18). */
export type GroupEnemy = {
  /** Its kind: the library's id. */
  readonly id: string;
  readonly role: Role;
  readonly level: number;
  /** Where it stood, in metres: the player at the origin, facing along y. */
  readonly place: Point;
  /** What kills it from full (BIBLE §10). Absent: it has no stats, as the neutral dummy. */
  readonly effectiveHealth?: number;
  /** When it first became the target. Absent: it never did. */
  readonly targetedAt?: number;
  /** Absent: it lived through the fight. */
  readonly diedAt?: number;
  /**
   * Seconds from the weapon being ready to fire at it, the retarget time after it became the target,
   * to its death. Absent: it died before, or not as the target.
   */
  readonly timeToKill?: number;
  /** What its layers lost, overkill out: while it was the target, and while another was. */
  readonly taken: { readonly asTarget: number; readonly splash: number };
  /** Absent: it lived through the fight. */
  readonly killedBy?: Blow;
  /** What each of its layers had left. */
  readonly layers: Readonly<Record<Layer, readonly Step[]>>;
  /** What each step of the fight dealt it, direct and DoT. */
  readonly dealt: Series;
  /** Its damage sources and its statuses' uptimes, over its life. */
  readonly summary: Summary;
};

/** What the enemy shown is of: the fight's length, the library and the scenario. */
export type Showing = {
  readonly lasted: number;
  readonly library: Library;
  readonly scenario: Scenario;
};

type Of = { readonly foe: Foe; readonly record: FoeRecord; readonly index: number };

/** The hits and ticks that landed on the enemy, with its statuses as its own record. */
const landedOn = (fought: Fought, group: GroupRecord, index: number): Fought => ({
  ...fought,
  hits: fought.hits.filter((_, each) => group.hitsOn[each] === index),
  ticks: fought.ticks.filter((_, each) => group.ticksOn[each] === index),
  kept: must(group.foes[index], 'Each enemy has its record').statuses.map(({ at, statuses }) => ({
    at,
    statuses,
    switches: NO_STATUSES,
  })),
});

const healthOf = (landed: Fought, { foe, showing }: { foe: Foe; showing: Showing }) => {
  const stats = enemyStats({ ...showing.scenario.enemy, id: foe.id }, showing.library);
  const first = landed.hits[0]?.hit.trace;
  return stats && { effectiveHealth: effectiveHealth(stats, first === undefined ? [] : [first]) };
};

/** Seconds from the weapon being ready to fire at it to its death, where it died after. */
const killTime = (targeted: Targeted | undefined, diedAt: number | undefined) => {
  if (targeted === undefined || diedAt === undefined || diedAt < targeted.readyAt) return {};
  return { timeToKill: diedAt - targeted.readyAt };
};

/** When it became the target and died, the time to kill it between, and what killed it. */
const timesOf = (group: GroupRecord, { record, index }: Of) => {
  const targeted = group.targets.find(({ target }) => target === index);
  const { diedAt, killedBy } = record;
  return {
    ...(targeted && { targetedAt: targeted.at }),
    ...(diedAt !== undefined && { diedAt }),
    ...killTime(targeted, diedAt),
    ...(killedBy && { killedBy }),
  };
};

/** Each enemy of a group fight, as it went (BIBLE §18). */
export const groupEnemiesOf = (
  fought: Fought,
  group: GroupRecord & { readonly start: readonly Foe[] },
  showing: Showing,
): readonly GroupEnemy[] =>
  group.start.map((foe, index) => {
    const record = must(group.foes[index], 'Each enemy has its record');
    const landed = landedOn(fought, group, index);
    const life = record.diedAt ?? showing.lasted;
    const { hit, tick, splash } = record.taken;
    return {
      ...{ id: foe.id, role: foe.role, level: showing.scenario.enemy.level, place: foe.place },
      ...healthOf(landed, { foe, showing }),
      ...timesOf(group, { foe, record, index }),
      taken: { asTarget: hit + tick - splash, splash },
      layers: layersOf(record.layers),
      dealt: seriesOf(landed, showing.lasted),
      summary: summaryOf([tallyOf(landed, { lasted: life, conditionals: [] })]),
    };
  });
