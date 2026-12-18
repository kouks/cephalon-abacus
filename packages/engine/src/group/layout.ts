import type { Formed, Group } from '@abacus/data/schema/group';

import type { Point, Spot } from './formations';
import { presetOf } from './formations';
import { countsOf, drawnDeal, evenDeal } from './kinds';

/** One enemy of a group: its kind, and where it stands. */
export type Member = Point & { readonly id: string };

/** Where a run draws from, and how far away the preset's nearest row stands. */
export type Laying = {
  readonly distance: number;
  /** Draws in [0, 1) for a Monte Carlo run. Absent: expected value, the nominal layout. */
  readonly draw?: (() => number) | undefined;
};

/** A draw's offset within ±`stray`. */
const offset = (stray: number, draw: () => number) => (2 * draw() - 1) * stray;

/** Each spot moved within its stray on each axis, and its pack's centre within the pack's. */
const strayed = (
  spots: readonly Spot[],
  stray: ReturnType<typeof presetOf>['stray'],
  draw: () => number,
) => {
  const packs = [...new Set(spots.map(({ pack }) => pack))];
  const moves = new Map(
    packs.map((pack) => [pack, [offset(stray.pack, draw), offset(stray.pack, draw)]]),
  );
  return spots.map((spot) => {
    const [x = 0, y = 0] = moves.get(spot.pack) ?? [];
    return {
      ...spot,
      x: spot.x + x + offset(stray.member, draw),
      y: spot.y + y + offset(stray.member, draw),
    };
  });
};

/** A preset's enemies (BIBLE §18): the nominal layout and even deal, or a run's drawn ones. */
const formed = (group: Formed, { distance, draw }: Laying): Member[] => {
  const { spots, stray } = presetOf(group.formation, { count: group.count, distance });
  const even = evenDeal(countsOf(group.roster, group.count));
  if (draw === undefined) return spots.map(({ x, y }, index) => ({ id: even[index] ?? '', x, y }));
  const placed = strayed(spots, stray, draw);
  const kinds = drawnDeal(
    even,
    spots.map(({ pack }) => pack),
    draw,
  );
  return placed.map(({ x, y }, index) => ({ id: kinds[index] ?? '', x, y }));
};

/**
 * A group's enemies and where each stands (BIBLE §18): a case's places as it gives them, or a
 * preset's, laid out at the scenario's distance. The same draws lay out the same group.
 */
export const layoutOf = (group: Group, laying: Laying): readonly Member[] =>
  'placed' in group ? group.placed : formed(group, laying);
