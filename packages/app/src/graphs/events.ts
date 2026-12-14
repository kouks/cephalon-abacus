/** What can happen in a fight that the graphs mark, with the glyph that marks it: never colour alone. */
export const EVENT_KINDS = {
  reload: { name: 'Reloads', one: 'Reload', glyph: 'R' },
  cast: { name: 'Casts', one: 'Ability cast', glyph: '✦' },
  kill: { name: 'Kills elsewhere', one: 'Kill elsewhere', glyph: '▲' },
  incarnon: { name: 'Incarnon form', one: 'Incarnon form', glyph: '◈' },
  swap: { name: 'Incarnon swaps', one: 'Incarnon swap', glyph: '◆' },
  break: { name: 'Breaks', one: 'Layer broken', glyph: '◇' },
  death: { name: 'Death', one: 'Enemy dies', glyph: '✕' },
  end: { name: 'End of the run', one: 'End of the run, the enemy alive', glyph: '■' },
} as const;

export type EventKind = keyof typeof EVENT_KINDS;

/** Something that happened in the fight: at a moment, or over a stretch of it (a reload, an Incarnon swap, the form). */
export type FightEvent = {
  readonly kind: EventKind;
  readonly t: number;
  readonly until?: number;
  /** Its own words, where its kind's say less: "Resupply cast". */
  readonly label?: string;
};

/** A line or band every graph draws for an event that is shown. */
export type Mark = {
  readonly id: string;
  readonly t: number;
  readonly until?: number;
};

/** The marks of the events of the kinds shown, each with its kind. */
export const marksOf = (
  events: readonly FightEvent[],
  shown: readonly EventKind[],
): readonly (Mark & FightEvent)[] =>
  events.flatMap((event, index) =>
    shown.includes(event.kind) ? [{ id: `${event.kind}-${String(index)}`, ...event }] : [],
  );
