import { formatStat } from '@/format/numbers';
import { enemiesOf } from '@/results/targetWords';

import { makeUpOf } from '../roles';
import type { GroupMapProps } from './GroupMap';

/** The picture's units: its size, where the player stands, and where the scale runs. */
const WIDTH = 318;
const HEIGHT = 170;
const LEFT = 26;
const MIDDLE = 72;
const AXIS = 144;
/** What a mark takes beyond its place. */
const MARGIN = 12;
const TICKS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
const MOST_TICKS = 7;

type Places = GroupMapProps['layout']['enemies'];

/** Units to a metre, the same both ways: as many as fit the farthest and the widest. */
const scaleOf = (enemies: Places) => {
  const farthest = Math.max(1, ...enemies.map(({ y }) => y));
  const widest = Math.max(1, ...enemies.map(({ x }) => Math.abs(x)));
  return Math.min((WIDTH - LEFT - MARGIN) / farthest, (MIDDLE - MARGIN) / widest);
};

/** The scale's line, and a label at each round distance: 0, 5 m, 10 m. */
const axisOf = (scale: number) => {
  const metres = (WIDTH - LEFT - MARGIN) / scale;
  const step = TICKS.find((each) => metres / each < MOST_TICKS) ?? metres;
  const ticks = Array.from({ length: Math.floor(metres / step) + 1 }, (_, index) => {
    const at = index * step;
    return { x: LEFT + at * scale, label: at === 0 ? '0' : `${formatStat(at)} m` };
  });
  const marks = ticks.map(({ x }) => `M${String(x)} ${String(AXIS)}v4`).join('');
  const line = `M${String(LEFT)} ${String(AXIS)}H${String(WIDTH - MARGIN)}${marks}`;
  return { line, ticks, labelsAt: AXIS + 17 };
};

/** "18 enemies from above, 10 to 22.5 m ahead of you. The first target is 12.5 m away." */
const wordsOf = ({ enemies, first }: GroupMapProps['layout']) => {
  const far = enemies.map(({ x, y }) => Math.hypot(x, y));
  const [nearest, farthest] = [Math.min(...far), Math.max(...far)].map(formatStat);
  const range = nearest === farthest ? nearest : `${nearest ?? ''} to ${farthest ?? ''}`;
  const target = `The first target is ${formatStat(far[first] ?? 0)} m away.`;
  return `${enemiesOf(enemies.length)} from above, ${range ?? ''} m ahead of you. ${target}`;
};

/** The engine's places, the player at the origin facing along y, turned so that ahead is right. */
export const useGroupMap = ({ layout, radius }: GroupMapProps) => {
  const { enemies, first } = layout;
  const scale = scaleOf(enemies);
  const placed = enemies.map(({ x, y, role }) => ({
    role,
    cx: LEFT + y * scale,
    cy: MIDDLE + x * scale,
  }));
  // Smaller where a metre is few units, so neighbours stay apart.
  const size = Math.min(1, Math.max(0.5, scale / 7));
  const target = placed[first];
  return {
    words: wordsOf(layout),
    box: {
      viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
      player: `translate(${String(LEFT)} ${String(MIDDLE)})`,
    },
    axis: axisOf(scale),
    marks: placed.map(({ role, cx, cy }, id) => ({
      id,
      role,
      transform: `translate(${String(cx)} ${String(cy)}) scale(${String(size)})`,
    })),
    first: { cx: target?.cx ?? 0, cy: target?.cy ?? 0 },
    radius: radius === undefined ? undefined : radius * scale,
    makeUp: makeUpOf(layout),
  };
};
