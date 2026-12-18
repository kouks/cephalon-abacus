import type { Enemy } from '@abacus/data/schema/enemy';

import type { LuaTable } from '../lua';
import { numberAt, tableAt } from '../read';

/** "Their base Overguard is 12": every Eximus but Archwing, Warden and Prosecutor ones (Overguard). */
const EXIMUS_OVERGUARD = 12;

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
    baseHealth: health,
    baseShield: numberAt(stats, 'EximusShield') ?? base.baseShield,
    baseArmor: numberAt(stats, 'EximusArmor') ?? base.baseArmor,
    baseOverguard: numberAt(stats, 'EximusOverguard') ?? EXIMUS_OVERGUARD,
    flags: [...(base.flags ?? []), 'eximus'],
    role: 'eximus',
  };
};
