import type { Attack } from '@abacus/data/schema/attack';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { ModdedStat } from './moddedStat';

/** A stat no bonus changes. */
const unmodded = (value: number): ModdedStat => ({ base: value, value, totals: [] });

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
