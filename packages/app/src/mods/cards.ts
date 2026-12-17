import type { Module } from '@abacus/data/schema/module';

import type { Palette } from '@/theme/palette';

import type { Fit } from './drain';
import { drainAt } from './drain';

export type Material = keyof Palette['rarity'];

/** Its card's look: a riven's, its family's, or its rarity's (the reference's ModCardA2). */
export const materialOf = ({ kind, family, rarity }: Module): Material =>
  kind === 'riven' ? 'riven' : (family ?? rarity ?? 'common');

/** One mark for each of `count`, the first `filled` of them filled: rank pips, set pieces. */
export const marksOf = (count: number, filled: number): readonly boolean[] =>
  Array.from({ length: count }, (_, index) => index < filled);

/** What a slot did to a mod's drain, for those who can't see its colour. */
export const FIT_NOTES: Readonly<Record<Fit, string>> = {
  matched: ', halved by a matching polarity',
  mismatched: ', raised by another polarity',
  neutral: '',
};

/** The drain a card shows: its slot's, or at its rank; none for a module that drains nothing. */
export const shownDrain = (mod: Module, rank: number, inSlot: number | undefined) =>
  mod.drain === undefined ? undefined : (inSlot ?? drainAt(mod, rank));

/** A mod's set: how many pieces it has and the build wears, and its boost to them (ABA-514). */
export type SetWorn = {
  readonly equipped: number;
  readonly pieces: number;
  /** How much stronger each piece's values are with all of them worn: 0.25. Absent: none. */
  readonly boost?: number;
};

/** What a set multiplies its pieces' values by: 1 + its boost once all of them are worn. */
export const setBoostOf = (set: SetWorn | undefined) =>
  set?.boost !== undefined && set.equipped >= set.pieces ? 1 + set.boost : 1;

/** A set's marks, a piece each, those equipped filled. */
export const setMarksOf = (set: SetWorn | undefined) =>
  set === undefined
    ? { setDots: [], setLabel: undefined }
    : {
        setDots: marksOf(set.pieces, set.equipped),
        setLabel: `Set: ${String(set.equipped)} of ${String(set.pieces)}`,
      };
