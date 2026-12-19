import { formatStat } from '@/format/numbers';
import { marksOf } from '@/graphs/events';
import { eventsOf } from '@/sample/events';
import { logKindsOf } from '@/sample/eventLog';

import type { EventsViewProps } from './EventsView';

/** "9 of 18 events in 9 to 12 s". */
const wordsOf = ({ log, kinds, window }: EventsViewProps) => {
  const shown = log.rows.filter((row) => kinds.includes(row.kind)).length;
  const where =
    window === undefined
      ? 'the whole run'
      : `${formatStat(window.from)} to ${formatStat(window.until)} s`;
  return `${String(shown)} of ${String(log.rows.length)} events in ${where}`;
};

/** The overview, a toggle for each kind with its count, and the rows of the kinds shown. */
export const useEventsView = (props: EventsViewProps) => {
  const { fight, library, log, window, onWindow, kinds, onToggleKind } = props;
  const isGroup = fight.timeline.group !== undefined;
  return {
    overview: {
      fight,
      library,
      onWindow,
      marks: marksOf(eventsOf(fight), props.shown),
      ...(window && { window }),
    },
    toggles: logKindsOf({ fight, library, words: props.words }, log.rows).map(
      ({ id, label, count }) => ({
        id,
        label,
        count,
        isSelected: count > 0 && kinds.includes(id),
        onChange: (isShown: boolean) => onToggleKind(id, isShown),
        ...(count === 0 && { disabledReason: 'None in the window' }),
      }),
    ),
    words: wordsOf(props),
    table: {
      label: 'Events in the window',
      hasFoes: isGroup,
      rows: log.rows.filter((row) => kinds.includes(row.kind)),
      total: {
        label: `Direct damage in the window${isGroup ? ', overkill left out' : ''}`,
        value: log.direct,
      },
    },
  };
};
