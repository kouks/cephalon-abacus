import type { SimulationResult } from '@abacus/engine';

import type { FightEvent } from '@/graphs/events';

/** The run's Incarnon form as stretches: from the end of each swap to it until the swap back, or the end. */
const formsOf = ({ timeline, lasted }: SimulationResult): readonly FightEvent[] => {
  const forms: FightEvent[] = [];
  let from: number | undefined;
  for (const event of timeline.events) {
    if (event.kind !== 'swap') continue;
    if (event.toForm) from = event.until;
    else forms.push({ kind: 'incarnon', t: from ?? 0, until: event.t });
    if (!event.toForm) from = undefined;
  }
  return from === undefined ? forms : [...forms, { kind: 'incarnon', t: from, until: lasted }];
};

/**
 * What the events lane marks: reloads, ability casts, each named by its module where it has one
 * (ABA-390), kills elsewhere, breaks, the death or the run's end alive, and the Incarnon form, each
 * swap to it or back a stretch of its own, which the gun can't fire through, or a moment where it
 * takes none, a melee form's (ABA-339, ABA-401).
 */
export const eventsOf = (fight: SimulationResult): readonly FightEvent[] =>
  [
    ...formsOf(fight),
    ...(fight.timeToKill === undefined ? [{ kind: 'end' as const, t: fight.lasted }] : []),
    ...fight.timeline.events.flatMap((event): readonly FightEvent[] => {
      if (event.kind === 'reload') return [{ kind: 'reload', t: event.t, until: event.until }];
      if (event.kind === 'cast') {
        const label = event.source && `${event.source.name} cast`;
        return [{ kind: 'cast', t: event.t, ...(label !== undefined && { label }) }];
      }
      // A group's targets wait for its own screens (BIBLE §18).
      if (event.kind === 'target') return [];
      if (event.kind === 'swap') {
        return [{ kind: 'swap', t: event.t, ...(event.until > event.t && { until: event.until }) }];
      }
      return [{ kind: event.kind, t: event.t }];
    }),
  ].toSorted((one, other) => one.t - other.t);
