import { formatStat } from '@/format/numbers';
import { enemiesOf } from '@/results/targetWords';

import { makeUpOf } from '../roles';
import type { GroupMapProps } from './GroupMap';

/**
 * The picture's units: its size, the last place a mark has, the row the player stands on, and where
 * the scale runs. A run's is larger, with room for a number beside its last mark.
 */
const SMALL = { width: 318, height: 170, end: 306, middle: 72, axis: 144 };
const LARGE = { width: 626, height: 250, end: 600, middle: 112, axis: 224 };
const LEFT = 26;
/** What a mark takes beyond its place. */
const MARGIN = 12;
const TICKS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const MOST_TICKS = 7;

type Size = typeof SMALL;
type Places = GroupMapProps['layout']['enemies'];

/** Units to a metre, the same both ways: as many as fit the farthest and the widest. */
const scaleOf = (enemies: Places, { end, middle }: Size) => {
  const farthest = Math.max(1, ...enemies.map(({ y }) => y));
  const widest = Math.max(1, ...enemies.map(({ x }) => Math.abs(x)));
  return Math.min((end - LEFT) / farthest, (middle - MARGIN) / widest);
};

/** The scale's line, and a label at each round distance: 0, 5 m, 10 m. */
const axisOf = (scale: number, { end, axis }: Size) => {
  const metres = (end - LEFT) / scale;
  const step = TICKS.find((each) => metres / each < MOST_TICKS) ?? metres;
  const ticks = Array.from({ length: Math.floor(metres / step) + 1 }, (_, index) => {
    const at = index * step;
    return { x: LEFT + at * scale, label: at === 0 ? '0' : `${formatStat(at)} m` };
  });
  const marks = ticks.map(({ x }) => `M${String(x)} ${String(axis)}v4`).join('');
  const line = `M${String(LEFT)} ${String(axis)}H${String(end)}${marks}`;
  return { line, ticks, labelsAt: axis + 17 };
};

/** A melee player moves to each target, so the map gives no distance from them (ABA-620). */
const MOVES = 'You move to each target';

/**
 * "18 enemies from above, 10 to 22.5 m ahead of you. The first target is 12.5 m away.", or "18
 * enemies from above. You move to each target." for a melee weapon.
 */
const wordsOf = ({ enemies, first, beside }: GroupMapProps['layout']) => {
  if (beside !== undefined) return `${enemiesOf(enemies.length)} from above. ${MOVES}.`;
  const far = enemies.map(({ x, y }) => Math.hypot(x, y));
  const [nearest, farthest] = [Math.min(...far), Math.max(...far)].map(formatStat);
  const range = nearest === farthest ? nearest : `${nearest ?? ''} to ${farthest ?? ''}`;
  const target = `The first target is ${formatStat(far[first] ?? 0)} m away.`;
  return `${enemiesOf(enemies.length)} from above, ${range ?? ''} m ahead of you. ${target}`;
};

/** What the marks are: a run's ring is on the one picked, where one is. */
const legendOf = ({ layout, run }: GroupMapProps) => ({
  hasYou: layout.beside === undefined,
  makeUp: makeUpOf(layout),
  ring: run === undefined ? 'First target' : run.picked === undefined ? undefined : 'Picked',
  hasHollow: run?.enemies.some(({ isHollow }) => isHollow) === true,
  notes: [
    ...(layout.beside === undefined ? [] : [MOVES]),
    ...(run === undefined ? [] : ['Numbered in the order they died']),
  ],
});

/** The engine's places, the player at the origin facing along y, turned so that ahead is right. */
export const useGroupMap = (props: GroupMapProps) => {
  const { layout, radius, run } = props;
  const { enemies, first } = layout;
  const box = run === undefined ? SMALL : LARGE;
  const scale = scaleOf(enemies, box);
  const placed = enemies.map(({ x, y, role }) => ({
    role,
    cx: LEFT + y * scale,
    cy: box.middle + x * scale,
  }));
  // Smaller where a metre is few units, so neighbours stay apart.
  const size = Math.min(1, Math.max(0.5, scale / 7));
  const ringed = run === undefined ? first : run.picked;
  const target = ringed === undefined ? undefined : placed[ringed];
  return {
    words: wordsOf(layout),
    box: {
      viewBox: `0 0 ${String(box.width)} ${String(box.height)}`,
      player:
        layout.beside === undefined
          ? `translate(${String(LEFT)} ${String(box.middle)})`
          : undefined,
    },
    axis: axisOf(scale, box),
    marks: placed.map(({ role, cx, cy }, id) => ({
      id,
      role,
      place: `translate(${String(cx)} ${String(cy)})`,
      size: `scale(${String(size)})`,
      ...run?.enemies[id],
      onPress: run && (() => run.onPick(id)),
    })),
    ring: target && { cx: target.cx, cy: target.cy },
    radius: radius === undefined ? undefined : radius * scale,
    legend: legendOf(props),
  };
};
