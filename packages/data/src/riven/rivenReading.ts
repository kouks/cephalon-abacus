/**
 * What a riven's stats, as its card shows them, say of it (ABA-352): which are negative, what each
 * rolls for its weapon's kind and the riven's counts, and the name their rolls give it.
 */
import type { RivenKind, RivenTrait } from '@/schema/rivenTrait';
import type { Weapon } from '@/schema/weapon';

import type { RivenRange } from './rivenRolls';
import { isCurse, rivenNameOf, rivenRange, rollOf } from './rivenRolls';

/** The kind of riven a weapon takes, by its slot and class; none where no riven fits. */
export const rivenKindOf = ({
  slot,
  class: classes,
}: Pick<Weapon, 'slot' | 'class'>): RivenKind | undefined => {
  if (slot === 'primary') return classes.includes('shotgun') ? 'shotgun' : 'rifle';
  if (slot === 'secondary') return 'pistol';
  return slot === 'archgun' || slot === 'melee' ? slot : undefined;
};

export type ShownStat = { readonly trait: RivenTrait; readonly shown: number };

export type StatReading = {
  readonly isCurse: boolean;
  /** Undefined where the kind can't roll it, or no riven has the counts. */
  readonly range: RivenRange | undefined;
};

export type RivenReading = {
  readonly stats: readonly StatReading[];
  /** "Critatis", without the weapon's name; undefined but for 2 or 3 positives. */
  readonly name: string | undefined;
};

/** Its stats' readings, in their order, and its name. */
export const rivenReadingOf = (
  stats: readonly ShownStat[],
  { kind, rank }: { readonly kind: RivenKind; readonly rank: number },
): RivenReading => {
  const curses = stats.map(({ trait, shown }) => isCurse(trait, kind, shown) === true);
  const negatives = curses.filter(Boolean).length;
  const counts = { positives: stats.length - negatives, negatives };
  const read = stats.map(({ trait, shown }, at) => {
    const options = { kind, counts, curse: curses[at] === true, rank };
    return {
      trait,
      roll: rollOf(trait, options, shown),
      isCurse: options.curse,
      range: rivenRange(trait, options),
    };
  });
  const positives = read.flatMap(({ trait, roll, isCurse: curse }) =>
    curse || roll === undefined ? [] : [{ trait, roll }],
  );
  return {
    stats: read.map(({ isCurse: curse, range }) => ({ isCurse: curse, range })),
    name: rivenNameOf(positives),
  };
};
