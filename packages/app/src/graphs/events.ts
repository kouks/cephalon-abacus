import type { Role } from '@abacus/data/schema/enemy';

import type { BarTip } from './series';

/** What can happen in a fight that the graphs mark, with the glyph that marks it: never colour alone. */
export const EVENT_KINDS = {
  reload: { name: 'Reloads', one: 'Reload', glyph: 'R' },
  cast: { name: 'Casts', one: 'Ability cast', glyph: '✦' },
  kill: { name: 'Kills elsewhere', one: 'Kill elsewhere', glyph: '▲' },
  /** A group's own enemies, each marked by its role (KillMarks). */
  fallen: { name: 'Kills', one: 'Kill', glyph: '●' },
  incarnon: { name: 'Incarnon form', one: 'Incarnon form', glyph: '◈' },
  swap: { name: 'Incarnon swaps', one: 'Incarnon swap', glyph: '◆' },
  break: { name: 'Breaks', one: 'Layer broken', glyph: '◇' },
  death: { name: 'Death', one: 'Enemy dies', glyph: '✕' },
  cleared: { name: 'Group cleared', one: 'The group is cleared', glyph: '⚑' },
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

/** The enemies of a group that died at one moment. */
export type Kill = {
  readonly id: string;
  readonly t: number;
  /** The mark it has: the target's role where it was among them, hollow where none ever was. */
  readonly role: Role;
  readonly isHollow: boolean;
  readonly count: number;
  /** Who died, of what, and whether as the target. */
  readonly tip: BarTip;
};

/** A line or band every graph draws for an event that is shown. */
export type Mark = {
  readonly id: string;
  readonly t: number;
  readonly until?: number;
};

/** The marks of the events of the kinds shown, each with its kind; a group's kills, too many, have none. */
export const marksOf = (
  events: readonly FightEvent[],
  shown: readonly EventKind[],
): readonly (Mark & FightEvent)[] =>
  events.flatMap((event, index) =>
    event.kind !== 'fallen' && shown.includes(event.kind)
      ? [{ id: `${event.kind}-${String(index)}`, ...event }]
      : [],
  );
