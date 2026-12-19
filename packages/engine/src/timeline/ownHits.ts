import { reachesTarget } from '@/resolve/factors/rangeFactor';

import type { PelletHit } from './pellet';

/** A hit of the weapon's own that gets to the enemy: the extra hits a module makes meet none. */
export const isOwn = ({ hit }: PelletHit) =>
  hit.trace.extraOf === undefined && reachesTarget(hit.trace.factors);

/** How many pellets some hits are. */
export const amountOf = (hits: readonly PelletHit[]) =>
  hits.reduce((sum, { amount }) => sum + amount, 0);

/** Below this, a pellet is sure to land, as its shares add up to it. */
const SURE = 1e-9;

/** How much of a shot lands at least one of these hits: all of it, but for what its pellets miss. */
export const anyOf = (hits: readonly PelletHit[], weight: number): number => {
  const landed = new Map<number, number>();
  for (const { pellet, amount } of hits) landed.set(pellet, (landed.get(pellet) ?? 0) + amount);
  const missed = [...landed.values()].reduce((none, amount) => none * (1 - amount / weight), 1);
  return missed < SURE ? weight : weight * (1 - missed);
};
