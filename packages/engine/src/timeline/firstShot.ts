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

/** A conditional a fight sets shot by shot, whatever the scenario says: a magazine's first shot. */
export const isPerShot = ({ trigger }: Pick<Conditional, 'trigger'>): boolean =>
  trigger === 'whileFirstInMagazine';

/** The stacks, with each conditional set shot by shot at its most on a first shot, else at none. */
export const withFirstShot = (
  stacks: Stacks,
  conditionals: readonly Conditional[],
  isFirst: boolean,
): Stacks => {
  const perShot = conditionals.filter(isPerShot);
  if (perShot.length === 0) return stacks;
  const next = new Map(stacks);
  for (const { key, maxStacks } of perShot) next.set(key, isFirst ? maxStacks : 0);
  return next;
};
