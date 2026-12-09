import type { Weapon } from '@abacus/data/schema/weapon';

import { capacityOf, drainIn } from './drain';
import type { SlotState } from './slots';

/** What its mods and exilus mod drain, of the capacity it has; an arcane drains none. */
export const capacityUsed = (weapon: Weapon, slots: readonly SlotState[]) => {
  const used = slots.reduce(
    (sum, { polarity, equipped }) =>
      equipped === undefined ? sum : sum + drainIn(equipped.mod, equipped.rank, polarity),
    0,
  );
  return { used, total: capacityOf(weapon) };
};

/** The meter's words: "74 of 76", or what it is over by. */
export const capacityLabel = (used: number, total: number) =>
  used > total
    ? `${String(used)} of ${String(total)}, ${String(used - total)} over`
    : `${String(used)} of ${String(total)}`;
