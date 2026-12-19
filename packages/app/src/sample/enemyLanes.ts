import type { Library } from '@abacus/data/load/library';
import type { GroupTimeline, SimulationResult } from '@abacus/engine';

import { formatShare, formatStat } from '@/format/numbers';

import { leftAt } from './eventTargets';
import { foesOf, type Stretch, stretchesOf } from './foes';
import { endedOf } from './kills';
import { stacksAt } from './lines';

const EPSILON = 1e-9;

/** Each enemy of a battle group, in the order they died: how long it lived, and when it was the target (ABA-602). */
export const enemyLanesOf = (
  { timeline: { group }, lasted }: SimulationResult,
  library: Library,
) => {
  if (group === undefined) return undefined;
  const stretches = stretchesOf(group, lasted);
  return {
    group,
    stretches,
    foes: foesOf(group, library),
    rows: endedOf(group, library).map(({ enemy: { diedAt }, foe }) => ({
      key: String(foe.index),
      ...{ name: foe.short, role: foe.role, isHollow: foe.isHollow, lasted },
      ...(diedAt !== undefined && { diedAt }),
      stretches: stretches
        .filter(({ enemy }) => enemy === foe.index)
        .map(({ range: { from, until } }) => ({ t: from, until })),
    })),
  };
};

/** The target at a moment: the last to have become it. */
const targetAt = (stretches: readonly Stretch[], t: number) =>
  stretches.findLast(({ range }) => range.from <= t + EPSILON)?.enemy;

/** Who the target was at a moment, what it had left, and how many were alive. */
export const groupRowsAt = (
  { group, foes, stretches }: NonNullable<ReturnType<typeof enemyLanesOf>>,
  t: number,
) => {
  const index = targetAt(stretches, t) ?? 0;
  const [foe, enemy] = [foes[index], group.enemies[index]];
  return [
    ...(foe === undefined || enemy === undefined
      ? []
      : [
          {
            ...{ key: 'target', label: 'Target', value: foe.short },
            foe: { role: foe.role, isHollow: foe.isHollow },
          },
          { key: 'left', label: 'Its health left', value: formatShare(leftAt(enemy, t)) },
        ]),
    {
      ...{ key: 'alive', label: 'Enemies alive' },
      value: `${formatStat(stacksAt(group.alive, t))} of ${String(group.enemies.length)}`,
    },
  ];
};

/** The Select's id for whoever is the target. */
const TARGET = 'target';

/** Where a group's target changes, a rule through its statuses' lanes. */
const changesOf = (group: GroupTimeline, lasted: number) =>
  stretchesOf(group, lasted)
    .slice(1)
    .map(({ range: { from } }, index) => ({ id: `target-${String(index)}`, t: from }));

/** Whose statuses the lanes show: the target's, with a rule where it changes, or those of the enemy pinned. */
export const statusesOnOf = (
  { timeline: { group }, lasted }: SimulationResult,
  library: Library,
  pinned: number | undefined,
) =>
  group && {
    value: pinned === undefined ? TARGET : String(pinned),
    options: [
      { id: TARGET, label: 'The target' },
      ...endedOf(group, library)
        .filter(({ enemy }) => enemy.statuses.length > 0)
        .map(({ foe: { index, short, role, isHollow } }) => ({
          ...{ id: String(index), label: short },
          foe: { role, isHollow },
        })),
    ],
    changes: pinned === undefined ? changesOf(group, lasted) : [],
  };

/** The enemy a choice of the Select pins: none for the target. */
export const pinnedBy = (id: string) => (id === TARGET ? undefined : Number(id));

/** The statuses on the enemy pinned, gone with it when it dies, else the run's own: the target's. */
export const statusesOf = ({ timeline }: SimulationResult, pinned: number | undefined) => {
  const enemy = pinned === undefined ? undefined : timeline.group?.enemies[pinned];
  if (enemy === undefined) return timeline;
  const { statuses, stacks, diedAt } = enemy;
  const end = diedAt === undefined ? [] : [{ t: diedAt, value: 0 }];
  return {
    stacks,
    statuses: statuses.map(({ status, steps }) => ({ status, steps: [...steps, ...end] })),
  };
};
