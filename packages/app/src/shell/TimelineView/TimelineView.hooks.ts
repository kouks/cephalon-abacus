import { marksOf } from '@/graphs/events';
import { eventsOf } from '@/sample/events';
import { shownIn } from '@/sample/graphView';
import { readingAt } from '@/sample/reading';
import { countOf, GROUPS, rowsShown, shownLanes } from '@/sample/timelineLanes';

import type { TimelineViewProps } from './TimelineView';

/** A toggle for each group, its count but the weapon's, and why it is off where it has no rows. */
const togglesOf = ({ lanes, groups, onToggleGroup }: TimelineViewProps) =>
  GROUPS.map(({ id, label, empty }) => {
    const count = countOf(lanes, id);
    return {
      id,
      label,
      count: id === 'weapon' ? undefined : count,
      isSelected: count > 0 && groups.includes(id),
      onChange: (isOn: boolean) => onToggleGroup(id, isOn),
      ...(count === 0 && { disabledReason: empty }),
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
    lane: { events, start, end, shown, onToggle: props.onToggleKind },
    cursor:
      rowsShown(props.lanes, groups) === 0
        ? undefined
        : { start, end, readingAt: (t: number) => readingAt(lanes, t) },
    lanes: { lanes, start, end, marks },
    axis: { start, end },
  };
};
