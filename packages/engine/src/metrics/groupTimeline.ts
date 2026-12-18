import type { Fought } from '@/timeline/fight';
import type { Foe } from '@/timeline/foe';
import type { FoeRecord, GroupRecord } from '@/timeline/groupRecord';

import { type GroupEnemy, groupEnemiesOf, type Showing } from './groupEnemies';
import { type Step, stepped } from './steps';

export type { GroupEnemy } from './groupEnemies';

/** One kind of a group's enemies (BIBLE §18): how many, how many died, and the median time to kill one. */
export type GroupKind = {
  readonly id: string;
  readonly count: number;
  readonly died: number;
  /** The median of their times to kill as the target. Absent: none died as the target. */
  readonly timeToKill?: number;
};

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
};

type Left = FoeRecord['layers'][number]['left'];

const totalOf = ({ overguard, shield, health }: Left) => overguard + shield + health;

/** The group's layers added up, each time an enemy's changed. */
const leftOf = (foes: readonly FoeRecord[]): readonly Step[] => {
  const totals = foes.map(({ layers }) => (layers[0] ? totalOf(layers[0].left) : 0));
  const changes = foes
    .flatMap(({ layers }, index) => layers.slice(1).map(({ at, left }) => ({ at, index, left })))
    .sort((one, other) => one.at - other.at);
  let value = totals.reduce((sum, total) => sum + total, 0);
  const steps: Step[] = [{ t: 0, value }];
  for (const { at, index, left } of changes) {
    value += totalOf(left) - (totals[index] ?? 0);
    totals[index] = totalOf(left);
    stepped(steps, at, value);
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

/** The nearest-rank median, as the spread's. */
const medianOf = (values: readonly number[]) =>
  [...values].sort((one, other) => one - other)[Math.max(Math.ceil(values.length / 2) - 1, 0)];

const kindsOf = (enemies: readonly GroupEnemy[]): readonly GroupKind[] =>
  [...Map.groupBy(enemies, ({ id }) => id)].map(([id, each]) => {
    const median = medianOf(each.flatMap(({ timeToKill }) => timeToKill ?? []));
    return {
      id,
      count: each.length,
      died: each.filter(({ diedAt }) => diedAt !== undefined).length,
      ...(median !== undefined && { timeToKill: median }),
    };
  });

/** A group fight's enemies, their kinds and the group over time, as the fight shown went (BIBLE §18). */
export const groupTimelineOf = (
  fought: Fought,
  group: GroupRecord & { readonly start: readonly Foe[] },
  showing: Showing,
): GroupTimeline => {
  const enemies = groupEnemiesOf(fought, group, showing);
  return {
    enemies,
    kinds: kindsOf(enemies),
    left: leftOf(group.foes),
    alive: aliveOf(group.foes),
    target: group.targets.map(({ at, target }) => ({ t: at, value: target })),
  };
};
