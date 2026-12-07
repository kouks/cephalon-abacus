import type { Loadout } from '@/build/loadout';

import type { Strike } from './strikes';

/**
 * A shot's strikes at each shot since the reload, each built once, for a weapon whose hooks patch
 * its attack (the Kohm's spool, BIBLE §14). None for a weapon without hooks.
 */
export const hookedOf = (
  { weapon }: Loadout,
  strikesAt: (shot: number) => readonly Strike[],
): ((shot: number) => readonly Strike[]) | undefined => {
  if ((weapon.perkHooks ?? []).length === 0) return undefined;
  const built = new Map<number, readonly Strike[]>();
  return (shot) => {
    const strikes = built.get(shot) ?? strikesAt(shot);
    built.set(shot, strikes);
    return strikes;
  };
};
