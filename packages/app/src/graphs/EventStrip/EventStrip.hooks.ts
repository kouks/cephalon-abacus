import { formatStat } from '@/format/numbers';

import { EVENT_KINDS, type EventKind, marksOf } from '../events';
import { leftOf, widthOf } from '../time';
import type { EventStripProps } from './EventStrip';

/** A toggle for each kind that happened, and a marker for each event shown. */
export const useEventStrip = ({ events, end, shown, onToggle }: EventStripProps) => {
  const kinds = (Object.keys(EVENT_KINDS) as EventKind[]).filter((kind) =>
    events.some((event) => event.kind === kind),
  );
  return {
    toggles: kinds.map((kind) => ({
      kind,
      ...EVENT_KINDS[kind],
      isSelected: shown.includes(kind),
      onChange: (isShown: boolean) => onToggle(kind, isShown),
    })),
    markers: marksOf(events, shown).map(({ id, kind, t, until }) => {
      const { glyph, one } = EVENT_KINDS[kind];
      return {
        id,
        glyph,
        title: `${one} at ${formatStat(t)} s`,
        isBand: until !== undefined,
        style:
          until === undefined
            ? { left: leftOf(t, end) }
            : { left: leftOf(t, end), width: widthOf(t, until, end) },
      };
    }),
  };
};
