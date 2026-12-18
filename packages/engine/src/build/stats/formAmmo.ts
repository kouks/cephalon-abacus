import type { Attack } from '@abacus/data/schema/attack';
import type { Weapon } from '@abacus/data/schema/weapon';

import { bucketSteps } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';

import type { ModdedStat } from './moddedStat';
import { modStat, totalIn, unmodded, whereAny } from './moddedStat';

/** An Incarnon form's attack (BIBLE §14). */
export const isForm = ({ flags = [] }: Attack): boolean => flags.includes('incarnon');

/** The combo multiplier a melee form's heavy attack turns it on at (BIBLE §14). Absent: no melee form. */
export const meleeFormAt = ({ incarnon }: Weapon): number | undefined =>
  incarnon?.charge.source === 'heavyAtCombo' ? incarnon.charge.combo : undefined;

type Ammo = { readonly magazine?: ModdedStat; readonly reloadTime?: ModdedStat };

/**
 * An Incarnon form's ammo is its full gauge, in rounds, which neither mods nor Ammo Efficiency
 * change, and the swap back takes what a reload does (the wiki's Laetum page). Any other attack's
 * is the weapon's.
 */
export const formAmmo = ({ incarnon }: Weapon, attack: Attack, ammo: Ammo): Ammo =>
  incarnon === undefined || incarnon.charge.source === 'heavyAtCombo' || !isForm(attack)
    ? ammo
    : {
        magazine: unmodded(incarnon.charge.max),
        ...(ammo.reloadTime === undefined ? {} : { reloadTime: ammo.reloadTime }),
      };

/** Ammo Efficiency, which an Incarnon form's rounds don't take. */
export const formEfficiency = (attack: Attack, efficiency: ModdedStat): ModdedStat =>
  isForm(attack) ? unmodded(0) : efficiency;

/**
 * Ammo efficiency: its bucket's, at most 75%, then what spends no ammo at all makes the rest free,
 * past the cap: Arcane Pistoleer's infinite ammo, a whole 100% (ABA-451).
 */
export const modEfficiency = (totals: BucketTotals): ModdedStat => {
  const efficiency = modStat(totals, 0, ['ammoEfficiency']);
  const cost = totalIn(totals, 'ammoCost');
  const spent = modStat(totals, 1, ['ammoCost']).value;
  const value = 1 - (1 - efficiency.value) * spent;
  const parts = bucketSteps(cost, 1).flatMap((step) => step.parts);
  return {
    ...efficiency,
    value,
    totals: [...efficiency.totals, ...whereAny(cost)],
    steps: [
      ...efficiency.steps,
      ...(parts.length === 0
        ? []
        : [{ how: 'cost' as const, from: efficiency.value, value, parts, by: spent }]),
    ],
  };
};
