import type { Weapon } from '@abacus/data/schema/weapon';

import { capacityOf, drainIn } from './drain';
import type { SlotState } from './slots';

/** What a named stance in its slot adds to a melee weapon's capacity; the class's own combos add none. */
export const STANCE_CAPACITY = 10;

/**
 * What its mods and exilus mod drain, of the capacity it has and what a stance adds (`bonus`); an
 * arcane drains none.
 */
export const capacityUsed = (weapon: Weapon, slots: readonly SlotState[], bonus = 0) => {
  const used = slots.reduce(
    (sum, { polarity, equipped }) =>
      equipped === undefined ? sum : sum + drainIn(equipped.mod, equipped.rank, polarity),
    0,
  );
  return { used, total: capacityOf(weapon) + bonus };
};

/** The meter's words: "74 of 76", or what it is over by. */
export const capacityLabel = (used: number, total: number) =>
  used > total
    ? `${String(used)} of ${String(total)}, ${String(used - total)} over`
    : `${String(used)} of ${String(total)}`;
