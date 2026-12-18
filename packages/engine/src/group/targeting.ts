import type { Role } from '@abacus/data/schema/enemy';
import type { Group } from '@abacus/data/schema/group';
import { VALUE_ORDER } from '@abacus/data/schema/group';

import type { Point } from './formations';

/** An enemy the fight may take next: where it stands, its role, and whether it still lives. */
export type Candidate = {
  readonly place: Point;
  readonly role: Role;
  readonly isAlive: boolean;
};

export type Targeting = Group['targeting'];

const apart = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);
const ORIGIN: Point = { x: 0, y: 0 };

type Ranked = { readonly index: number; readonly key: readonly number[] };

/** The first by its key, in order, and then by its place among them. */
const firstOf = (ranked: readonly Ranked[]): number | undefined =>
  ranked.toSorted((a, b) => {
    const differ = a.key.findIndex((each, at) => each !== b.key[at]);
    return differ === -1 ? a.index - b.index : (a.key[differ] ?? 0) - (b.key[differ] ?? 0);
  })[0]?.index;

/** How many others alive stand within the radius of each. */
const neighboursOf = (alive: readonly (Candidate & { index: number })[], radius: number) =>
  alive.map(
    ({ place, index }) =>
      alive.filter((other) => other.index !== index && apart(place, other.place) <= radius).length,
  );

/**
 * The enemy the fight takes next, by its place among them (BIBLE §18): by value, its role in
 * VALUE_ORDER and then the nearest; by density, the one with the most others alive within the
 * radius and then the nearest. Absent: none lives.
 */
export const nextTarget = (
  candidates: readonly Candidate[],
  targeting: Targeting,
): number | undefined => {
  const alive = candidates.flatMap((each, index) => (each.isAlive ? [{ ...each, index }] : []));
  const nearness = alive.map(({ place }) => apart(place, ORIGIN));
  const neighbours = targeting.rule === 'density' ? neighboursOf(alive, targeting.radius) : [];
  const ranked = alive.map(({ role, index }, at) => {
    const first = targeting.rule === 'value' ? VALUE_ORDER.indexOf(role) : -(neighbours[at] ?? 0);
    return { index, key: [first, nearness[at] ?? 0] };
  });
  return firstOf(ranked);
};
