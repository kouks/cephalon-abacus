import type { Attack } from '@abacus/data/schema/attack';

import type { Roller } from './roller';

/** Whether an attack's multishot merges into one hit on a target, as a beam's does (BIBLE §6). */
export const mergesMultishot = ({ flags = [] }: Pick<Attack, 'flags'>): boolean =>
  flags.includes('mergeMultishotHits');

/**
 * How many pellets a merged hit sums (the wiki's Multishot page): the whole of its multishot, or one
 * more, as likely as the rest. A multishot of 2.5 merges 2 or 3, each half the time.
 */
export const mergedCounts = (multishot: number): ReadonlyMap<number, number> => {
  const whole = Math.floor(Math.max(multishot, 0));
  const rest = Math.max(multishot, 0) - whole;
  return new Map([
    ...(rest < 1 ? [[whole, 1 - rest] as const] : []),
    ...(rest > 0 ? [[whole + 1, rest] as const] : []),
  ]);
};

/**
 * The counts a hit of an attack merges, as the roller picks them for this much of a hit: one of them
 * drawn, a mix in expected value. An attack that doesn't merge is one pellet a hit.
 */
export const countsPicked = (
  {
    attack,
    stats,
  }: {
    readonly attack: Pick<Attack, 'flags'>;
    readonly stats: { readonly multishot: { readonly value: number } };
  },
  roller: Roller,
  share: number,
): ReadonlyMap<number, number> =>
  mergesMultishot(attack)
    ? roller.pick(mergedCounts(stats.multishot.value), share)
    : new Map([[1, share]]);
