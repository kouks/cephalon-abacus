import type { Enemy } from '@abacus/data/schema/enemy';

import type { LuaTable } from '../lua';
import { numberAt, tableAt } from '../read';

/** "Their base Overguard is 12": every Eximus but Archwing, Warden and Prosecutor ones (Overguard). */
const EXIMUS_OVERGUARD = 12;

/**
 * The health its Eximus grows from: `EximusHealth`, which is the unit's own on most entries. Tau's
 * give the Codex's instead, which has the Eximus's level 1 increase in it (375's 412), and "are not an
 * Eximus unit's base health before this" (Enemy Level Scaling), or -1 for unknown: the unit's own.
 */
const healthOf = (eximusHealth: number, { baseHealth }: Enemy) => {
  const inCodex = Math.floor(Math.max(1.1 * baseHealth, 0.25 * (baseHealth + 900)));
  return eximusHealth <= 0 || eximusHealth === inCodex ? baseHealth : eximusHealth;
};

/**
 * Its Eximus, where the wiki's data gives it one (`EximusHealth`, ABA-163): an enemy of its own,
 * flagged, with its own stats where the data has them and the Eximus Overguard. Its health grows as
 * an Eximus's does (scaling.json's `eximus` rule).
 */
export const eximusOf = (
  entry: LuaTable,
  base: Enemy,
): Readonly<Record<string, unknown>> | undefined => {
  const stats = tableAt(entry, 'Stats') ?? {};
  const health = numberAt(stats, 'EximusHealth');
  if (health === undefined) return undefined;
  return {
    // Its internal name isn't its base's.
    ...Object.fromEntries(Object.entries(base).filter(([key]) => key !== 'uniqueName')),
    id: `${base.id}-eximus`,
    name: `${base.name} Eximus`,
    baseHealth: healthOf(health, base),
    baseShield: numberAt(stats, 'EximusShield') ?? base.baseShield,
    baseArmor: numberAt(stats, 'EximusArmor') ?? base.baseArmor,
    baseOverguard: numberAt(stats, 'EximusOverguard') ?? EXIMUS_OVERGUARD,
    flags: [...(base.flags ?? []), 'eximus'],
    role: 'eximus',
  };
};
