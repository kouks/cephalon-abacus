import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Role } from '@abacus/data/schema/enemy';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import type { Point } from '@/group/formations';
import type { Fought } from '@/timeline/fight';
import type { Foe } from '@/timeline/foe';
import type { Blow, FoeRecord, GroupRecord } from '@/timeline/groupRecord';
import type { Series } from '@/timeline/series';
import { seriesOf } from '@/timeline/series';

import { buildMetrics } from './buildMetrics';
import { againstKind } from './groupSetup';
import { killTimeOf, type Reached, reachedOf, type Recorded } from './groupTally';
import { keptOn, type StackLife, stackLivesOf } from './stackLives';
import { type StatusSteps, statusStepsOf } from './stackSteps';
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
  readonly taken: Reached;
  /** Absent: it lived through the fight. */
  readonly killedBy?: Blow;
  /** Each status's stacks on it, over its life, as the timeline has the target's (ABA-591). */
  readonly statuses: readonly StatusSteps[];
  /** Each stack of a status on it, from when it landed until it ended, or the enemy died (ABA-591). */
  readonly stacks: readonly StackLife[];
  /** What each of its layers had left. */
  readonly layers: Readonly<Record<Layer, readonly Step[]>>;
  /** What each step of the fight dealt it, direct and DoT. */
  readonly dealt: Series;
  /** Its damage sources and its statuses' uptimes, over its life. */
  readonly summary: Summary;
};

/** What the enemies shown are of: the fight's length, the library, the scenario and its assumptions. */
export type Showing = {
  readonly lasted: number;
  readonly library: Library;
  readonly scenario: Scenario;
  readonly assumptions: Partial<Assumptions>;
};

/** One enemy of the fight: its record, and its place among them. */
type Of = { readonly record: FoeRecord; readonly index: number };

/** The hits and ticks that landed on the enemy, with its statuses as its own record. */
const landedOn = (fought: Fought, group: GroupRecord, { record, index }: Of) => ({
  ...fought,
  hits: fought.hits.filter((_, each) => group.hitsOn[each] === index),
  ticks: fought.ticks.filter((_, each) => group.ticksOn[each] === index),
  kept: keptOn(record),
});

/** What kills each kind from full, as a fight against it alone has it, hit or not (ABA-595). */
const healthsOf = (start: readonly Foe[], { scenario, library, assumptions }: Showing) => {
  const kinds = new Set(start.map(({ id }) => id));
  return new Map(
    [...kinds].map((id) => {
      const { effectiveHealth } = buildMetrics(againstKind(scenario, id), library, assumptions);
      return [id, effectiveHealth === undefined ? {} : { effectiveHealth }];
    }),
  );
};

/** When it became the target and died, the time to kill it between, and what killed it. */
const timesOf = (group: GroupRecord, { record, index }: Of) => {
  const targeted = group.targets.find(({ target }) => target === index);
  const { diedAt, killedBy } = record;
  return {
    ...(targeted && { targetedAt: targeted.at }),
    ...(diedAt !== undefined && { diedAt }),
    ...killTimeOf(group, index),
    ...(killedBy && { killedBy }),
  };
};

/** Each enemy of a group fight, as it went (BIBLE §18). */
export const groupEnemiesOf = (
  fought: Fought,
  group: Recorded,
  showing: Showing,
): readonly GroupEnemy[] => {
  const healths = healthsOf(group.start, showing);
  return group.start.map((foe, index) => {
    const record = must(group.foes[index], 'Each enemy has its record');
    const life = record.diedAt ?? showing.lasted;
    const landed = landedOn(fought, group, { record, index });
    return {
      ...{ id: foe.id, role: foe.role, level: showing.scenario.enemy.level, place: foe.place },
      ...healths.get(foe.id),
      ...timesOf(group, { record, index }),
      taken: reachedOf(record.taken),
      statuses: statusStepsOf(landed.kept, life),
      stacks: stackLivesOf(landed.kept, life),
      layers: layersOf(record.layers),
      dealt: seriesOf(landed, showing.lasted),
      summary: summaryOf([tallyOf(landed, { lasted: life, conditionals: [] })]),
    };
  });
};
