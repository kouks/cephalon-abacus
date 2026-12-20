import { besideOf } from '@/group/standing';
import type { Fought } from '@/timeline/fight';
import type { FoeRecord } from '@/timeline/groupRecord';

import { type GroupEnemy, groupEnemiesOf, type Showing } from './groupEnemies';
import { type GroupKind, groupSummaryOf, groupTallyOf, type Recorded } from './groupTally';
import { type Step, stepped } from './steps';

export type { GroupEnemy } from './groupEnemies';
export type { GroupKind } from './groupTally';

/** A group fight's enemies and their kinds, and the group over time (BIBLE §18). */
export type GroupTimeline = {
  readonly enemies: readonly GroupEnemy[];
  readonly kinds: readonly GroupKind[];
  /** Every enemy's health, shields and Overguard, added up. */
  readonly left: readonly Step[];
  /** How many enemies were alive. */
  readonly alive: readonly Step[];
  /** The target, by its place among the enemies. */
  readonly target: readonly Step[];
  /** Where the player moves to each target, how far from it they fought: a melee weapon (ABA-620). */
  readonly beside?: number;
};

type Left = FoeRecord['layers'][number]['left'];

const totalOf = ({ overguard, shield, health }: Left) => overguard + shield + health;

/** The group's layers added up, each time an enemy's changed. */
const leftOf = (foes: readonly FoeRecord[]): readonly Step[] => {
  const totals = foes.map(({ layers }) => (layers[0] ? totalOf(layers[0].left) : 0));
  const changes = foes
    .flatMap(({ layers }, index) => layers.slice(1).map(({ at, left }) => ({ at, index, left })))
    .sort((one, other) => one.at - other.at);
  // Added up anew each time: a running sum's rounding would end a cleared group a hair off 0.
  const all = () => totals.reduce((sum, total) => sum + total, 0);
  const steps: Step[] = [{ t: 0, value: all() }];
  for (const { at, index, left } of changes) {
    totals[index] = totalOf(left);
    stepped(steps, at, all());
  }
  return steps;
};

const aliveOf = (foes: readonly FoeRecord[]): readonly Step[] => {
  const deaths = foes.flatMap(({ diedAt }) => (diedAt === undefined ? [] : [diedAt]));
  const steps: Step[] = [{ t: 0, value: foes.length }];
  deaths
    .sort((one, other) => one - other)
    .forEach((at, index) => stepped(steps, at, foes.length - index - 1));
  return steps;
};

/** Where the player moved to each target, how far from it they fought (ABA-620). */
const besideIn = ({ scenario, library }: Showing) => {
  const beside = besideOf(library.weapons.get(scenario.build.weaponId));
  return beside === undefined ? {} : { beside };
};

/** A group fight's enemies, their kinds and the group over time, as the fight shown went (BIBLE §18). */
export const groupTimelineOf = (
  fought: Fought,
  group: Recorded,
  showing: Showing,
): GroupTimeline => ({
  enemies: groupEnemiesOf(fought, group, showing),
  kinds: groupSummaryOf([groupTallyOf(group)]).kinds,
  left: leftOf(group.foes),
  alive: aliveOf(group.foes),
  target: group.targets.map(({ at, target }) => ({ t: at, value: target })),
  ...besideIn(showing),
});
