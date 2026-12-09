import type { Module, Polarity } from '@abacus/data/schema/module';
import type { Weapon } from '@abacus/data/schema/weapon';

/** How a slot's polarity meets a mod's. */
export type Fit = 'matched' | 'mismatched' | 'neutral';

/**
 * A slot of the mod's polarity, or a universal one, matches it; a slot of another polarity
 * doesn't; an unpolarized slot, or a mod with no polarity, is neutral. A universal slot takes
 * any polarity but Umbra (the wiki's Polarity page).
 */
export const fitOf = ({ polarity }: Module, slot: Polarity | undefined): Fit => {
  if (slot === undefined || polarity === undefined) return 'neutral';
  if (slot === polarity || (slot === 'universal' && polarity !== 'umbra')) return 'matched';
  return 'mismatched';
};

/** What a mod drains at a rank: its base drain and one a rank (Serration: 4, and 14 at rank 10). */
export const drainAt = ({ drain }: Module, rank: number) =>
  drain === undefined ? 0 : drain + rank;

/**
 * A match halves it, rounded up; another polarity adds a quarter, rounded to the nearest, as the
 * wiki's Mods page lists it (2 to 5 add 1, 6 to 9 add 2), where its Polarity page says rounded up.
 */
const BY_FIT: Readonly<Record<Fit, (drain: number) => number>> = {
  matched: (drain) => Math.ceil(drain / 2),
  mismatched: (drain) => drain + Math.round(drain / 4),
  neutral: (drain) => drain,
};

/** What a mod drains at a rank in a slot of a polarity. */
export const drainIn = (mod: Module, rank: number, slot: Polarity | undefined) =>
  BY_FIT[fitOf(mod, slot)](drainAt(mod, rank));

/** A weapon's capacity at its max rank, doubled by an Orokin Catalyst, which a build here has. */
export const capacityOf = ({ maxRank }: Weapon) => maxRank * 2;
