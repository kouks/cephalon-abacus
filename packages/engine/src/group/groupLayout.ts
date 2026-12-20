import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Role } from '@abacus/data/schema/enemy';
import { roleOf } from '@abacus/data/schema/enemy';
import type { Group } from '@abacus/data/schema/group';

import type { Member } from './layout';
import { layoutOf } from './layout';
import { besideOf } from './standing';
import { nextTarget } from './targeting';

/** A group before its fight (BIBLE §18): its enemies at their nominal places, and which is taken first. */
export type GroupLayout = {
  readonly enemies: readonly (Member & { readonly role: Role })[];
  /** The first target, by its place among them. */
  readonly first: number;
  /** Where the player moves to each target, how far from it they fight: a melee weapon (ABA-620). */
  readonly beside?: number;
};

/** The group, how far off the scenario stands it, and the weapon fighting it, which may move up. */
type Standing = { readonly group: Group; readonly distance: number; readonly weaponId?: string };

/**
 * A group as an expected-value fight starts it, the same distance off as its weapon fights it. Throws
 * if the library has no such enemy.
 */
export const groupLayout = (standing: Standing, library: Library): GroupLayout => {
  const { group, weaponId = '' } = standing;
  const beside = besideOf(library.weapons.get(weaponId));
  const enemies = layoutOf(group, { distance: beside ?? standing.distance }).map((member) => {
    const enemy = must(library.enemies.get(member.id), `No enemy "${member.id}"`);
    return { ...member, role: roleOf(enemy) };
  });
  const candidates = enemies.map(({ x, y, role }) => ({ place: { x, y }, role, isAlive: true }));
  const first = nextTarget(candidates, group.targeting) ?? 0;
  return { enemies, first, ...(beside !== undefined && { beside }) };
};
