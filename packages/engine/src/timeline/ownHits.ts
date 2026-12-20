import { reachesTarget } from '@/resolve/factors/rangeFactor';
import type { HitResult } from '@/resolve/resolveHit';

import type { PelletHit } from './pellet';

/** A hit of the weapon's own that gets to the enemy: the extra hits a module makes meet none. */
export const isOwn = ({ hit }: PelletHit) =>
  hit.trace.extraOf === undefined && reachesTarget(hit.trace.factors);

/** How likely a hit is to be of a crit tier or past it: 1 is a crit, 2 an orange one. */
export const tierShare = ({ tiers }: HitResult, least: number) =>
  tiers.reduce((sum, { tier, chance }) => (tier >= least ? sum + chance : sum), 0);

/** How many pellets some hits are. */
export const amountOf = (hits: readonly PelletHit[]) =>
  hits.reduce((sum, { amount }) => sum + amount, 0);

/** Below this, a pellet is sure to land, as its shares add up to it. */
const SURE = 1e-9;

/**
 * How much of a shot lands at least one of these hits: all of it, but for what its pellets miss. A
 * pellet that hits several enemies is sure to land once its shares add up to it.
 */
export const anyOf = (hits: readonly PelletHit[], weight: number): number => {
  const landed = new Map<number, number>();
  for (const { pellet, amount } of hits) landed.set(pellet, (landed.get(pellet) ?? 0) + amount);
  const missed = [...landed.values()].reduce(
    (none, amount) => none * Math.max(1 - amount / weight, 0),
    1,
  );
  return missed < SURE ? weight : weight * (1 - missed);
};
