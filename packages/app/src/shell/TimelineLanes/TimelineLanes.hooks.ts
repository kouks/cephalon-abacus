import { formatCompact } from '@/format/numbers';
import { valueAt } from '@/sample/lines';

import type { TimelineLanesProps } from './TimelineLanes';

/** Each group's lanes, a layer's with what it had left at the end, and the window every lane shows. */
export const useTimelineLanes = ({ lanes, start, end, marks }: TimelineLanesProps) => ({
  weapon: lanes.weapon,
  buffs: lanes.buffs,
  debuffs: lanes.debuffs,
  layers: lanes.layers?.map(({ id, label, points, most, color }) => ({
    id,
    label,
    side: formatCompact(valueAt(points, end)),
    line: { points, most, color },
  })),
  frame: { start, end, marks },
});
