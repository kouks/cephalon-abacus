import { formatCompact } from '@/format/numbers';
import { type Line, valueAt } from '@/sample/lines';

import type { TimelineLanesProps } from './TimelineLanes';

/** A line's lane: its name, what it was at the end, and the line. */
const lineLaneOf = ({ id, label, points, most, color }: Line, end: number) => ({
  id,
  label,
  side: formatCompact(valueAt(points, end)),
  line: { points, most, color },
});

/** Each group's lanes, a layer's with what it had left at the end, and the window every lane shows. */
export const useTimelineLanes = ({ lanes, start, end, marks }: TimelineLanesProps) => ({
  weapon: lanes.weapon,
  buffs: lanes.buffs,
  debuffs: lanes.debuffs,
  layers: lanes.layers?.map((line) => lineLaneOf(line, end)),
  combo: lanes.combo && lineLaneOf(lanes.combo, end),
  tennokai: lanes.tennokai && lineLaneOf(lanes.tennokai, end),
  frame: { start, end, marks },
});
