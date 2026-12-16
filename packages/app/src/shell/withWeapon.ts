import type { Library } from '@abacus/data/load/library';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fittingOn } from '@/mods/layout';

import { type Build, withSlots } from './builds';

/**
 * The build on another weapon, its tab named for it, with the mods that fit it. What was the old
 * one's goes: its firing mode, evolutions, stance, combat settings and Forma. Its label stays.
 */
export const withWeapon = (build: Build, weapon: Weapon, library: Library): Build => {
  const { conditionals, elementOrder } = build.build;
  const moved = {
    ...build,
    polarities: {},
    name: weapon.name,
    build: { weaponId: weapon.id, modules: [], conditionals, elementOrder },
  };
  return withSlots(moved, fittingOn(build.slots, weapon, library));
};
