import { formatStat } from '@/format/numbers';

import { EVENT_KINDS, type EventKind, type FightEvent, marksOf } from '../events';
import { isIn, placeIn, widthIn } from '../time';
import type { EventStripProps } from './EventStrip';

const count = (events: readonly FightEvent[], kind: EventKind) =>
  events.filter((event) => event.kind === kind).length;

/** The run's events in a few words: "4 reloads · death". */
const summaryOf = (events: readonly FightEvent[]) => {
  const reloads = count(events, 'reload');
  const breaks = count(events, 'break');
  return [
    ...(reloads > 0 ? [`${String(reloads)} ${reloads === 1 ? 'reload' : 'reloads'}`] : []),
    ...(breaks > 0 ? [`${String(breaks)} ${breaks === 1 ? 'break' : 'breaks'}`] : []),
    ...(count(events, 'death') > 0 ? ['death'] : []),
  ].join(' · ');
};

/** A band's words, its name and how long it lasted: "Reload · 3.7 s". */
const bandText = (kind: EventKind, t: number, until: number) =>
  `${kind === 'incarnon' ? 'Incarnon form' : EVENT_KINDS[kind].one} · ${formatStat(until - t)} s`;

/** What the run's events add up to, a menu of the kinds that happened, and a marker for each shown. */
export const useEventStrip = (props: EventStripProps) => {
  const { events, shown, onToggle } = props;
  const kinds = (Object.keys(EVENT_KINDS) as EventKind[]).filter((kind) => count(events, kind) > 0);
  return {
    summary: summaryOf(events),
    menu: {
      trigger: { icon: 'more' as const, label: 'Events shown', variant: 'ghost' as const },
      items: kinds.map((kind) => ({
        id: kind,
        label: EVENT_KINDS[kind].name,
        isChecked: shown.includes(kind),
      })),
      onAction: (id: string) => {
        const kind = kinds.find((each) => each === id);
        if (kind !== undefined) onToggle(kind, !shown.includes(kind));
      },
    },
    markers: marksOf(events, shown)
      .filter(({ t, until }) => isIn(t, until, props))
      .map(({ id, kind, t, until, label = EVENT_KINDS[kind].one }) => ({
        id,
        glyph: EVENT_KINDS[kind].glyph,
        title: `${label} at ${formatStat(t)} s`,
        text: until === undefined ? '' : bandText(kind, t, until),
        isBand: until !== undefined,
        style: {
          left: placeIn(t, props),
          ...(until !== undefined && { width: widthIn(t, until, props) }),
        },
      })),
  };
};
