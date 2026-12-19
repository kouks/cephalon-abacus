import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Role } from '@abacus/data/schema/enemy';
import { roleOf } from '@abacus/data/schema/enemy';
import type { Group } from '@abacus/data/schema/group';

import type { Member } from './layout';
import { layoutOf } from './layout';
import { nextTarget } from './targeting';

/** A group before its fight (BIBLE §18): its enemies at their nominal places, and which is taken first. */
export type GroupLayout = {
  readonly enemies: readonly (Member & { readonly role: Role })[];
  /** The first target, by its place among them. */
  readonly first: number;
};

type Standing = { readonly group: Group; readonly distance: number };

/** A group as an expected-value fight starts it. Throws if the library has no such enemy. */
export const groupLayout = ({ group, distance }: Standing, library: Library): GroupLayout => {
  const enemies = layoutOf(group, { distance }).map((member) => {
    const enemy = must(library.enemies.get(member.id), `No enemy "${member.id}"`);
    return { ...member, role: roleOf(enemy) };
  });
  const candidates = enemies.map(({ x, y, role }) => ({ place: { x, y }, role, isAlive: true }));
  return { enemies, first: nextTarget(candidates, group.targeting) ?? 0 };
};
