import type { Module, Polarity } from '@abacus/data/schema/module';

import type { SetWorn } from './cards';

/** A module in a slot, at its rank. */
export type Equipped = {
  readonly mod: Module;
  readonly rank: number;
  /** What it adds to the expected fight's DPS, formatted (ABA-462). */
  readonly gain?: string;
  /** Its build's gains are being fought. */
  readonly isGainPending?: boolean;
  readonly set?: SetWorn;
};

export type SlotState = {
  readonly polarity?: Polarity;
  readonly equipped?: Equipped;
  /** The next mod picked goes in it: marked while the picker is open. */
  readonly isNext?: true;
};

/** A mod slot by its place, or the exilus or arcane slot. */
export type SlotId = number | 'exilus' | 'arcane';

/** A slot's id as a drag carries it, read back: "3" is slot 3. */
export const slotIdOf = (text: string): SlotId =>
  text === 'exilus' || text === 'arcane' ? text : Number(text);
