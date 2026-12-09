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

/** A set's marks, a piece each, those equipped filled. */
export const setMarksOf = (
  set: { readonly equipped: number; readonly pieces: number } | undefined,
) =>
  set === undefined
    ? { setDots: [], setLabel: undefined }
    : {
        setDots: marksOf(set.pieces, set.equipped),
        setLabel: `Set: ${String(set.equipped)} of ${String(set.pieces)}`,
      };
