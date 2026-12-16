import type { Stacks } from '@/build/contributions';
import type { Conditional } from '@/build/types';

import type { Cycle } from './cycle';
import type { CycleState } from './weaponCycle';

/** To 9 places, so a share of rounds a shot spends sums to the whole round it should. */
const rounded = (value: number) => Math.round(value * 1e9) / 1e9;

/**
 * Whether a magazine's next shot is its first (Primed Chamber's page, ABA-504): the counter, in
 * rounds and rounded up, reads one less than its most after it. Without ammo efficiency that is
 * the first shot alone; with it, more (the page's Vulkar: its 4th to 7th); and a shot that spends
 * nothing never gets it. A magazine of one shot is fresh at every shot (the Vectis).
 */
export const isFirstInMagazine = ({ magazine, rounds }: Cycle, { shots }: CycleState): boolean => {
  if (magazine <= 1) return true;
  if (rounds === undefined || !Number.isFinite(magazine)) return false;
  const spent = rounded(((shots + 1) * rounds) / magazine);
  return spent >= 1 && spent < 2;
};

/**
 * Whether a magazine's next shot is its last (Synth Charge's page, ABA-513): the one that empties
 * it, a share of one in expected value counting as the shot, and no shot past it. A shot that spends
 * nothing never is.
 */
export const isLastInMagazine = ({ magazine }: Cycle, { shots }: CycleState): boolean =>
  Number.isFinite(magazine) &&
  rounded(shots) < rounded(magazine) &&
  rounded(shots + 1) >= rounded(magazine);

/** Which of a magazine's shots the next is. */
export type ShotIn = { readonly first: boolean; readonly last: boolean };

/** The conditionals a fight sets shot by shot, whatever the scenario says, and on which shot. */
const PER_SHOT: Partial<Record<Conditional['trigger'], keyof ShotIn>> = {
  whileFirstInMagazine: 'first',
  whileLastInMagazine: 'last',
};

/** A conditional a fight sets shot by shot: a magazine's first shot, or its last. */
export const isPerShot = ({ trigger }: Pick<Conditional, 'trigger'>): boolean =>
  PER_SHOT[trigger] !== undefined;

/** The stacks, with each conditional set shot by shot at its most on its shot, else at none. */
export const withShotIn = (
  stacks: Stacks,
  conditionals: readonly Conditional[],
  shot: ShotIn,
): Stacks => {
  const perShot = conditionals.filter(isPerShot);
  if (perShot.length === 0) return stacks;
  const next = new Map(stacks);
  for (const { key, maxStacks, trigger } of perShot) {
    const which = PER_SHOT[trigger];
    next.set(key, which !== undefined && shot[which] ? maxStacks : 0);
  }
  return next;
};
