import type { Library } from '@abacus/data/load/library';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fittingOn, isFitting } from '@/mods/layout';

import { type Build, withSlots } from './builds';

/**
 * The build on another weapon, its tab named for it, with the mods and buffs that fit it. What was the
 * old one's goes: its firing mode, evolutions, stance, combat settings and Forma. Its label stays, and
 * the switches of what came off go with the library's check (`withOwnSwitches`).
 */
export const withWeapon = (build: Build, weapon: Weapon, library: Library): Build => {
  const { conditionals, elementOrder } = build.build;
  const moved = {
    ...build,
    polarities: {},
    ...(build.buffs && { buffs: build.buffs.filter(isFitting(weapon, library)) }),
    name: weapon.name,
    build: { weaponId: weapon.id, modules: [], conditionals, elementOrder },
  };
  return withSlots(moved, fittingOn(build.slots, weapon, library));
};
