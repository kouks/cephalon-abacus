import { marksOf } from '@/graphs/events';
import { eventsOf } from '@/sample/events';
import { shownIn } from '@/sample/graphView';
import { killsOf } from '@/sample/kills';
import { readingAt } from '@/sample/reading';
import { countOf, GROUPS, rowsShown, shownLanes } from '@/sample/timelineLanes';

import { defined } from '@/ui/props';

import type { TimelineViewProps } from './TimelineView';

/** Why a group is off where it has no rows: the weapon's in its words, "fired no swing". */
const emptyOf = (lanes: TimelineViewProps['lanes'], { id, empty }: (typeof GROUPS)[number]) =>
  id === 'weapon' ? `The run fired no ${lanes.weapon.shot}` : empty;

/** A toggle for each group, a battle group's enemies among them, its count but the weapon's, and why it is off where it has no rows. */
const togglesOf = ({ lanes, groups, onToggleGroup }: TimelineViewProps) =>
  GROUPS.filter(({ id }) => id !== 'enemies' || lanes.enemies !== undefined).map((group) => {
    const { id, label } = group;
    const count = countOf(lanes, id);
    return {
      id,
      label,
      count: id === 'weapon' ? undefined : count,
      isSelected: count > 0 && groups.includes(id),
      onChange: (isOn: boolean) => onToggleGroup(id, isOn),
      ...(count === 0 && { disabledReason: emptyOf(lanes, group) }),
    };
  });

/** The overview, the groups to turn on, the events lane, the lanes of those on under a cursor, and the axis. */
export const useTimelineView = (props: TimelineViewProps) => {
  const { fight, library, window, onWindow, shown, groups } = props;
  const events = eventsOf(fight);
  const marks = marksOf(events, shown);
  const { start, end } = shownIn(window, fight.lasted);
  const lanes = shownLanes(props.lanes, groups);
  return {
    overview: { fight, library, onWindow, marks, ...(window && { window }) },
    toggles: togglesOf(props),
    lane: {
      ...{ events, start, end, shown, onToggle: props.onToggleKind },
      ...defined({ kills: killsOf(fight, library) }),
    },
    cursor:
      rowsShown(props.lanes, groups) === 0
        ? undefined
        : { start, end, readingAt: (t: number) => readingAt(lanes, t) },
    lanes: { lanes, start, end, marks, ...defined({ onPin: props.onPin }) },
    axis: { start, end },
  };
};
