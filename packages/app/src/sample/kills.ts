import type { Library } from '@abacus/data/load/library';
import type { GroupEnemy, GroupTimeline, SimulationResult } from '@abacus/engine';

import { capitalised, counted } from '@/format/attackWords';
import { formatSeconds } from '@/format/numbers';
import type { Kill } from '@/graphs/events';
import type { TargetLaneProps } from '@/graphs/TargetLane/TargetLane';

import { blowWords } from './eventTargets';
import { type Foe, foesOf, stretchesOf } from './foes';

type Dead = { readonly enemy: GroupEnemy; readonly foe: Foe; readonly diedAt: number };

const targetWords = ({ enemy, foe, diedAt }: Dead) =>
  foe.isHollow ? 'Never' : `For ${formatSeconds(diedAt - (enemy.targetedAt ?? diedAt))}`;

/** One enemy's death: what of, and how long it was the target. */
const aloneOf = (dead: Dead, library: Library) => ({
  heading: dead.foe.name,
  rows: [
    { key: 'by', label: 'By', value: capitalised(blowWords(dead.enemy, library)) },
    { key: 'target', label: 'The target', value: targetWords(dead) },
  ],
});

/** Several at once: each, and what of. */
const togetherOf = (dead: readonly Dead[], library: Library) => ({
  heading: counted(dead.length, 'kill'),
  rows: dead.map(({ enemy, foe }) => ({
    key: String(foe.index),
    label: foe.name,
    ...(foe.isHollow && { detail: 'never the target' }),
    value: capitalised(blowWords(enemy, library)),
  })),
});

/** The group's dead, in the order they died, the target before those its shot also killed. */
const deadOf = (group: GroupTimeline, library: Library): readonly Dead[] => {
  const foes = foesOf(group, library);
  return group.enemies
    .flatMap((enemy, index) => {
      const [foe, { diedAt }] = [foes[index], enemy];
      return foe === undefined || diedAt === undefined ? [] : [{ enemy, foe, diedAt }];
    })
    .toSorted(
      (one, other) =>
        one.diedAt - other.diedAt || Number(one.foe.isHollow) - Number(other.foe.isHollow),
    );
};

/** An enemy as the run left it, and its place in the order they died, where it did. */
export type Ended = {
  readonly enemy: GroupEnemy;
  readonly foe: Foe;
  readonly order: number | undefined;
};

/** Everyone in the order they died, then those that lived. */
export const endedOf = (group: GroupTimeline, library: Library): readonly Ended[] => [
  ...deadOf(group, library).map((dead, index) => ({ ...dead, order: index + 1 })),
  ...foesOf(group, library).flatMap((foe) => {
    const enemy = group.enemies[foe.index];
    return enemy === undefined || enemy.diedAt !== undefined
      ? []
      : [{ enemy, foe, order: undefined }];
  }),
];

/** Each moment enemies of the group died at, with who, what of, and whether as the target (ABA-600). */
export const killsOf = (
  { timeline: { group } }: SimulationResult,
  library: Library,
): readonly Kill[] | undefined =>
  group &&
  [...Map.groupBy(deadOf(group, library), ({ diedAt }) => diedAt)].flatMap(([t, dead]) => {
    const [first] = dead;
    if (first === undefined) return [];
    const { role, isHollow } = first.foe;
    const told = dead.length === 1 ? aloneOf(first, library) : togetherOf(dead, library);
    const tip = { title: `Killed at ${formatSeconds(t)}`, notes: [], ...told };
    return [{ id: `kill-${String(first.foe.index)}`, t, role, isHollow, count: dead.length, tip }];
  });

/** Who was the group's target when, how many were, and how many died without (ABA-600). */
export const targetLaneOf = (
  { timeline: { group }, lasted }: SimulationResult,
  library: Library,
): Pick<TargetLaneProps, 'summary' | 'stretches'> | undefined => {
  if (group === undefined) return undefined;
  const foes = foesOf(group, library);
  const splashed = deadOf(group, library).filter(({ foe }) => foe.isHollow).length;
  const targeted = foes.filter(({ isHollow }) => !isHollow).length;
  return {
    summary: [
      `${String(targeted)} targeted`,
      ...(splashed > 0 ? [`${String(splashed)} died of splash`] : []),
    ].join(' · '),
    stretches: stretchesOf(group, lasted).flatMap(({ enemy, range: { from: t, until } }, index) => {
      const foe = foes[enemy];
      if (foe === undefined) return [];
      return [{ id: `target-${String(index)}`, t, until, name: foe.short, role: foe.role }];
    }),
  };
};
