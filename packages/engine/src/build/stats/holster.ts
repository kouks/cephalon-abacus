import type { Attack } from '@abacus/data/schema/attack';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { BucketTotals } from '@/build/totalBuckets';

import { isForm } from './formAmmo';
import type { ModdedStat } from './moddedStat';
import { modStat } from './moddedStat';

type Ammo = { readonly magazine?: ModdedStat; readonly reloadTime?: ModdedStat };

/**
 * The share of the magazine reloaded a second while holstered: the weapon's own, plus what adds to
 * it (BIBLE §9). Reload speed doesn't change it (the wiki's Reload page).
 */
export const modHolster = ({ ammo }: Weapon, totals: BucketTotals): ModdedStat =>
  modStat(totals, ammo?.holsterReload ?? 0, ['holsterReload']);

/** Whether holstering refills this attack's magazine: not a battery's, nor an Incarnon form's. */
const refills = ({ ammo }: Weapon, attack: Attack, holster: ModdedStat) =>
  holster.value > 0 && ammo !== undefined && ammo.reloadStyle !== 'battery' && !isForm(attack);

/**
 * Reloading by holstering, where the build says so (BIBLE §9): the weapon is put away until its
 * magazine is full, 1 ÷ the rate, in place of the reload. Its base is the reload it replaces, so a
 * card reads reload → holstered, and its totals name the holster. The swap isn't counted.
 */
export const holsterAmmo = (
  weapon: Weapon,
  attack: Attack,
  { ammo, holster }: { readonly ammo: Ammo; readonly holster: ModdedStat },
): Ammo => {
  const reload = ammo.reloadTime;
  if (reload === undefined || !refills(weapon, attack, holster)) return ammo;
  const own = holster.base > 0 ? [{ value: holster.base, origin: 'innate' as const }] : [];
  const parts = [...own, ...holster.steps.flatMap((step) => step.parts)];
  const value = 1 / holster.value;
  const steps = [{ how: 'invert' as const, from: holster.value, value, parts }];
  return { ...ammo, reloadTime: { base: reload.value, value, totals: holster.totals, steps } };
};

/**
 * Reloading by casting, where the build says so (ABA-388): the magazine is full at once. Its base is
 * the reload it replaces, so a card reads reload → 0. An Incarnon form's reload stays the gun's.
 */
export const castAmmo = (attack: Attack, ammo: Ammo): Ammo => {
  const reload = ammo.reloadTime;
  if (reload === undefined || isForm(attack)) return ammo;
  const steps = [{ how: 'cast' as const, from: reload.value, value: 0, parts: [] }];
  return { ...ammo, reloadTime: { base: reload.value, value: 0, totals: [], steps } };
};
