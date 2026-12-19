import { createElement } from 'react';

import { formatCompact } from '@/format/numbers';
import { pinnedBy } from '@/sample/enemyLanes';
import { type Line, valueAt } from '@/sample/lines';
import { RoleMark } from '@/target/RoleMark/RoleMark';

import type { TimelineLanesProps } from './TimelineLanes';

/** A line's lane: its name, what it was at the end, and the line. */
const lineLaneOf = ({ id, label, points, most, color }: Line, end: number) => ({
  id,
  label,
  side: formatCompact(valueAt(points, end)),
  line: { points, most, color },
});

/** The statuses' lanes; a group's with whose they are, and a rule where its target changes. */
const debuffsOf = ({ lanes, start, end, marks, onPin }: TimelineLanesProps) => {
  const { debuffs, statusesOn } = lanes;
  if (debuffs === undefined) return undefined;
  const { value, options = [], changes = [] } = statusesOn ?? {};
  return {
    lanes: debuffs,
    words: changes.length > 0 ? 'A rule where the target changes' : undefined,
    pin: value !== undefined && {
      value,
      options: options.map(({ id, label, ...option }) => ({
        ...{ id, label },
        ...('foe' in option && { icon: createElement(RoleMark, option.foe) }),
      })),
      onChange: (id: string) => onPin?.(pinnedBy(id)),
    },
    frame: { start, end, marks: [...marks, ...changes] },
  };
};

/** Each group's lanes, a layer's with what it had left at the end, and the window every lane shows. */
export const useTimelineLanes = (props: TimelineLanesProps) => {
  const { lanes, start, end, marks } = props;
  return {
    weapon: lanes.weapon,
    enemies: lanes.enemies?.rows,
    buffs: lanes.buffs,
    debuffs: debuffsOf(props),
    layers: lanes.layers?.map((line) => lineLaneOf(line, end)),
    combo: lanes.combo && lineLaneOf(lanes.combo, end),
    tennokai: lanes.tennokai && lineLaneOf(lanes.tennokai, end),
    frame: { start, end, marks },
  };
};
