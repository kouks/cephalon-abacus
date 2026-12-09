import type { Module, Polarity } from '@abacus/data/schema/module';

/** A module in a slot, at its rank. */
export type Equipped = {
  readonly mod: Module;
  readonly rank: number;
  /** What it adds to burst DPS, formatted. */
  readonly gain?: string;
  readonly set?: { readonly equipped: number; readonly pieces: number };
};

export type SlotState = { readonly polarity?: Polarity; readonly equipped?: Equipped };

/** A mod slot by its place, or the exilus or arcane slot. */
export type SlotId = number | 'exilus' | 'arcane';
