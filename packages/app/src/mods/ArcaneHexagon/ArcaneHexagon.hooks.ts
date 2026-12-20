import type { Module } from '@abacus/data/schema/module';

import { arcaneGives } from '../arcaneGives';
import { materialOf } from '../cards';

/** What the arcane gives at its rank, its rarity, and both in words: "+360% damage". */
export const useArcaneHexagon = (mod: Module, rank: number | undefined) => {
  const { mark, amount, what } = arcaneGives(mod, rank ?? mod.rank?.max ?? 0);
  return {
    material: materialOf(mod),
    mark,
    amount,
    label: amount === undefined ? what : `${amount} ${what}`,
  };
};
