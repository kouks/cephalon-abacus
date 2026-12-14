import type { Loadout } from './loadout';
import type { Source } from './types';

/**
 * The module the player casts in place of reloading, where the build says so (`reloadByCast`): one
 * whose extra hits a reload clears, as Resupply's (ABA-388). Absent: the weapon reloads.
 */
export const reloadCaster = ({
  build,
  collected,
}: Pick<Loadout, 'build' | 'collected'>): Source | undefined =>
  build.reloadByCast === true
    ? collected.spawns.find(({ clearedByReload }) => clearedByReload === true)?.source
    : undefined;
