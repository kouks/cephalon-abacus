/** What can happen in a fight that the graphs mark, with the glyph that marks it: never colour alone. */
export const EVENT_KINDS = {
  reload: { name: 'Reloads', one: 'Reload', glyph: 'R' },
  kill: { name: 'Kills elsewhere', one: 'Kill elsewhere', glyph: '▲' },
  incarnon: { name: 'Incarnon', one: 'Incarnon form', glyph: '◆' },
  break: { name: 'Breaks', one: 'Layer broken', glyph: '◇' },
  death: { name: 'Death', one: 'Enemy dies', glyph: '✕' },
  end: { name: 'End of the run', one: 'End of the run, the enemy alive', glyph: '■' },
} as const;

export type EventKind = keyof typeof EVENT_KINDS;

/** Something that happened in the fight: at a moment, or over a stretch of it (a reload). */
export type FightEvent = { readonly kind: EventKind; readonly t: number; readonly until?: number };

/** A line or band every graph draws for an event that is shown, or the range picked. */
export type Mark = {
  readonly id: string;
  readonly t: number;
  readonly until?: number;
  /** The range picked, which stands apart from an event's band. */
  readonly isRange?: boolean;
};

/** The marks of the events of the kinds shown, each with its kind. */
export const marksOf = (
  events: readonly FightEvent[],
  shown: readonly EventKind[],
): readonly (Mark & FightEvent)[] =>
  events.flatMap((event, index) =>
    shown.includes(event.kind) ? [{ id: `${event.kind}-${String(index)}`, ...event }] : [],
  );
