import type { Scenario } from '@abacus/data/schema/scenario';

import type { Equipped } from './equip';
import type { Collected, Source } from './types';

/** The equipped modules the player can cast in place of a reload: Resupply, Blood Forge. */
export const castersOf = (equipped: readonly Equipped[]): readonly Source[] =>
  equipped
    .filter(({ module }) => module.reloadsByCast === true)
    .map(({ module }) => ({ id: module.id, name: module.name }));

type Casting = { readonly build: Scenario['build']; readonly collected: Collected };

/**
 * The module the player casts in place of reloading, where the build says so (`reloadByCast`):
 * the first that can be (ABA-388, ABA-543). Absent: the weapon reloads.
 */
export const reloadCaster = ({ build, collected }: Casting): Source | undefined =>
  build.reloadByCast === true ? collected.reloadCasters[0] : undefined;
