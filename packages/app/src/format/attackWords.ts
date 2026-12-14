import type { Weapon } from '@abacus/data/schema/weapon';

import { formatStat } from './numbers';

/**
 * What a weapon's attacks are made of, in its own words: a gun's shots of pellets, a melee
 * weapon's swings of hits, as its stance's combos are (Pavel, 2026-12-14; ABA-384).
 */
export type AttackWords = {
  readonly shot: string;
  readonly pellet: string;
  /** A melee weapon's most combo multiplier, where it isn't the game's 12x: its counter's words need it (ABA-385). */
  readonly comboMost?: number;
};

export const GUN_WORDS: AttackWords = { shot: 'shot', pellet: 'pellet' };

export const MELEE_WORDS: AttackWords = { shot: 'swing', pellet: 'hit' };

/** A melee weapon's words, or else a gun's, where the weapon isn't known yet too. */
export const attackWordsOf = (weapon: Weapon | undefined): AttackWords => {
  if (weapon?.melee === undefined) return GUN_WORDS;
  const { comboMost } = weapon.melee;
  return comboMost === undefined ? MELEE_WORDS : { ...MELEE_WORDS, comboMost };
};

/** A word that starts a label: "Shot", "Swing". */
export const capitalised = (word: string) => `${word[0]?.toUpperCase() ?? ''}${word.slice(1)}`;

/** A count and its word: "1 shot", "5 swings", "45 pellets". */
export const counted = (count: number, word: string) =>
  `${formatStat(count)} ${count === 1 ? word : `${word}s`}`;
