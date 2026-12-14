import type { SimulationResult } from '@abacus/engine';

import type { FightEvent } from '@/graphs/events';

/** The run's Incarnon form as stretches: from each swap to it until the swap back, or the end. */
const formsOf = ({ timeline, lasted }: SimulationResult): readonly FightEvent[] => {
  const forms: FightEvent[] = [];
  let from: number | undefined;
  for (const event of timeline.events) {
    if (event.kind !== 'swap') continue;
    if (event.toForm) from = event.t;
    else forms.push({ kind: 'incarnon', t: from ?? 0, until: event.t });
    if (!event.toForm) from = undefined;
  }
  return from === undefined ? forms : [...forms, { kind: 'incarnon', t: from, until: lasted }];
};

/** What the events lane marks: reloads, kills elsewhere, breaks, the death or the run's end alive, and the Incarnon form. */
export const eventsOf = (fight: SimulationResult): readonly FightEvent[] =>
  [
    ...(fight.timeToKill === undefined ? [{ kind: 'end' as const, t: fight.lasted }] : []),
    ...fight.timeline.events.flatMap((event): readonly FightEvent[] => {
      if (event.kind === 'reload') return [{ kind: 'reload', t: event.t, until: event.until }];
      // shortcut: casts have no marker yet; ABA-390 gives them one.
      return event.kind === 'swap' || event.kind === 'cast'
        ? []
        : [{ kind: event.kind, t: event.t }];
    }),
    ...formsOf(fight),
  ].toSorted((one, other) => one.t - other.t);
